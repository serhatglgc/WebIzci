import type { Job } from 'bullmq';
import type { PrismaClient } from '@webizci/db';
import type { ScanJobData, ScanProgressEvent } from '@webizci/shared';
import { chromium } from 'playwright';
import { crawl } from './crawler/crawler';
import { env } from './env';

/** Bir tarama işini baştan sona yürütür */
export async function processScan(job: Job<ScanJobData>, prisma: PrismaClient) {
  const { scanId } = job.data;
  const emit = (event: ScanProgressEvent) => job.updateProgress(event as unknown as object);

  const scan = await prisma.scan.findUnique({ where: { id: scanId } });
  if (!scan) throw new Error(`Tarama bulunamadı: ${scanId}`);

  await prisma.scan.update({
    where: { id: scanId },
    data: { status: 'RUNNING', startedAt: new Date(), error: null },
  });
  await emit({ type: 'status', status: 'RUNNING', message: 'Tarama başladı' });

  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ userAgent: env.userAgent });

    await crawl({
      context,
      startUrl: scan.url,
      maxPages: scan.maxPages,
      maxDepth: scan.maxDepth,
      delayMs: env.crawlDelayMs,
      timeoutMs: env.crawlTimeoutMs,
      userAgent: env.userAgent,
      log: (level, message) => emit({ type: 'log', level, message }),

      onPage: async (result, counts) => {
        const page = await prisma.page.upsert({
          where: { scanId_url: { scanId, url: result.url } },
          create: { scanId, ...result },
          update: { ...result },
        });
        await prisma.scan.update({
          where: { id: scanId },
          data: { pagesScanned: counts.scanned, pagesFound: counts.found },
        });
        await emit({
          type: 'page',
          page: {
            id: page.id,
            url: page.url,
            depth: page.depth,
            statusCode: page.statusCode,
            contentType: page.contentType,
            title: page.title,
            loadTimeMs: page.loadTimeMs,
            error: page.error,
          },
          pagesScanned: counts.scanned,
          pagesFound: counts.found,
        });

        // Faz 2 öncesi basit kırık bağlantı kaydı (site içi sayfalar)
        const broken = result.error || (result.statusCode !== null && result.statusCode >= 400);
        if (broken) {
          const finding = await prisma.finding.create({
            data: {
              scanId,
              pageId: page.id,
              category: 'BROKEN_LINK',
              severity: result.statusCode !== null && result.statusCode >= 500 ? 'HIGH' : 'MEDIUM',
              title: result.error
                ? 'Sayfa yüklenemedi'
                : `Kırık bağlantı (HTTP ${result.statusCode})`,
              description: result.error ?? `${result.url} adresi ${result.statusCode} döndürdü.`,
              recommendation:
                'Bağlantıyı güncelleyin, hedef sayfayı geri getirin veya 301 yönlendirmesi tanımlayın.',
            },
          });
          await emit({
            type: 'finding',
            finding: {
              id: finding.id,
              category: finding.category,
              severity: finding.severity,
              title: finding.title,
              description: finding.description,
              recommendation: finding.recommendation,
              pageUrl: page.url,
            },
          });
        }
      },
    });

    await prisma.scan.update({
      where: { id: scanId },
      data: { status: 'COMPLETED', finishedAt: new Date() },
    });
    await emit({ type: 'status', status: 'COMPLETED', message: 'Tarama tamamlandı' });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await prisma.scan.update({
      where: { id: scanId },
      data: { status: 'FAILED', finishedAt: new Date(), error: message },
    });
    throw err;
  } finally {
    await browser.close();
  }
}
