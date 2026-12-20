import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { Job } from 'bullmq';
import type { Prisma, PrismaClient } from '@webizci/db';
import {
  computeQualityScore,
  sortFindingsByPriority,
  type ScanJobData,
  type ScanProgressEvent,
} from '@webizci/shared';
import { chromium, type Browser } from 'playwright';
import { runAdaptiveTesting, type TaggedFinding } from './adaptive';
import {
  auditHttpToHttpsRedirect,
  auditLighthouse,
  auditLinks,
  auditPageAccessibility,
  auditPageVisual,
  auditSiteSeo,
  type AuditFinding,
} from './audits';
import { crawl } from './crawler/crawler';
import { env } from './env';
import { createLlmProvider } from './llm';
import { runPersonas } from './personas';
import { enrichRecommendation, generateScanPdfReport, maskSensitiveData, maskSensitiveText } from './reporting';

const STORAGE_DIR = resolve(__dirname, '../../../storage/scans');

/** Bir bulguyu kanıtlarıyla birlikte veritabanına kaydeder ve SSE ile yayınlar */
async function saveFinding(
  prisma: PrismaClient,
  scanId: string,
  pageId: string | null,
  pageUrl: string | null,
  f: AuditFinding,
  emit: (event: ScanProgressEvent) => Promise<unknown>,
  personaRunId: string | null = null,
) {
  const enriched = enrichRecommendation(f);
  const finding = await prisma.finding.create({
    data: {
      scanId,
      pageId,
      personaRunId,
      category: enriched.category,
      severity: enriched.severity,
      title: maskSensitiveText(enriched.title),
      description: maskSensitiveText(enriched.description),
      recommendation: maskSensitiveText(enriched.recommendation),
      selector: enriched.selector ?? null,
      evidence: enriched.evidence?.length
        ? {
            create: enriched.evidence.map((e) => ({
              type: e.type,
              path: e.path ?? null,
              data: e.data ? (maskSensitiveData(e.data) as Prisma.InputJsonValue) : undefined,
            })),
          }
        : undefined,
    },
    include: { evidence: true, personaRun: true },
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
      selector: finding.selector,
      pageUrl,
      persona: finding.personaRun?.persona ?? null,
      evidence: finding.evidence.map((e) => ({
        id: e.id,
        type: e.type,
        hasFile: Boolean(e.path),
        data: (e.data as Record<string, unknown> | null) ?? null,
      })),
    },
  });
}

/** Bir tarama işini baştan sona yürütür */
export async function processScan(job: Job<ScanJobData>, prisma: PrismaClient) {
  const { scanId } = job.data;
  const emit = (event: ScanProgressEvent) => job.updateProgress(event as unknown as object);
  const scanStorageDir = join(STORAGE_DIR, scanId);

  const scan = await prisma.scan.findUnique({ where: { id: scanId } });
  if (!scan) throw new Error(`Tarama bulunamadı: ${scanId}`);

  const isCancelled = async () => {
    const cur = await prisma.scan.findUnique({ where: { id: scanId }, select: { status: true } });
    return cur?.status === 'CANCELLED';
  };

  if (scan.status === 'CANCELLED') return;

  await prisma.scan.update({
    where: { id: scanId },
    data: { status: 'RUNNING', startedAt: new Date(), error: null },
  });
  await emit({ type: 'status', status: 'RUNNING', message: 'Tarama başladı' });

  let browser: Browser | null = null;
  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
    const context = await browser.newContext({ userAgent: env.userAgent });
    const crawledUrls: string[] = [];
    const collectedFindings: TaggedFinding[] = [];

    const summary = await crawl({
      context,
      startUrl: scan.url,
      maxPages: scan.maxPages,
      maxDepth: scan.maxDepth,
      delayMs: env.crawlDelayMs,
      timeoutMs: env.crawlTimeoutMs,
      userAgent: env.userAgent,
      shouldStop: isCancelled,
      log: (level, message) => emit({ type: 'log', level, message }),

      onPage: async ({ result, findings, page: pwPage }, counts) => {
        if (!result.error && (result.contentType?.includes('text/html') ?? false)) {
          crawledUrls.push(result.url);
        }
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

        // Kırık sayfa bulgusu
        const broken = result.error || (result.statusCode !== null && result.statusCode >= 400);
        if (broken) {
          findings.unshift({
            category: 'BROKEN_LINK',
            severity: result.statusCode !== null && result.statusCode >= 500 ? 'HIGH' : 'MEDIUM',
            title: result.error
              ? 'Sayfa yüklenemedi'
              : `Kırık bağlantı (HTTP ${result.statusCode})`,
            description: result.error ?? `${result.url} adresi ${result.statusCode} döndürdü.`,
            recommendation:
              'Bağlantıyı güncelleyin, hedef sayfayı geri getirin veya 301 yönlendirmesi tanımlayın.',
            evidence: [
              {
                type: 'NETWORK',
                data: { url: result.url, statusCode: result.statusCode, error: result.error },
              },
            ],
          });
        }

        // Faz 3: Görsel (mobil/tablet/masaüstü) ve WCAG erişilebilirlik denetimi
        const isHtml = result.contentType?.includes('text/html') ?? false;
        if (isHtml && !result.error) {
          try {
            const a11yFindings = await auditPageAccessibility(pwPage);
            findings.push(...a11yFindings);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            await emit({ type: 'log', level: 'warn', message: `axe-core atlandı (${result.url}): ${msg}` });
          }

          try {
            const visual = await auditPageVisual(pwPage, {
              screenshotDir: scanStorageDir,
              filePrefix: page.id,
            });
            findings.push(...visual.findings);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            await emit({ type: 'log', level: 'warn', message: `Görsel denetim atlandı (${result.url}): ${msg}` });
          }
        }

        // Kritik/yüksek bulgu varsa ekran görüntüsünü kanıt olarak kaydet
        let screenshotPath: string | null = null;
        const hasSevere = findings.some(
          (f) =>
            (f.severity === 'CRITICAL' || f.severity === 'HIGH') &&
            !f.evidence?.some((e) => e.type === 'SCREENSHOT'),
        );
        if (hasSevere && !result.error) {
          try {
            await mkdir(scanStorageDir, { recursive: true });
            screenshotPath = join(scanStorageDir, `${page.id}.png`);
            await pwPage.screenshot({ path: screenshotPath, fullPage: false });
          } catch {
            screenshotPath = null;
          }
        }

        for (const f of findings) {
          if (screenshotPath && (f.severity === 'CRITICAL' || f.severity === 'HIGH')) {
            f.evidence = [...(f.evidence ?? []), { type: 'SCREENSHOT', path: screenshotPath }];
          }
          collectedFindings.push({ finding: f, pageUrl: page.url });
          await saveFinding(prisma, scanId, page.id, page.url, f, emit);
        }
      },
    });

    // İptal edildiyse kalan aşamaları atla
    if (await isCancelled()) {
      await emit({ type: 'done', status: 'CANCELLED' });
      return;
    }

    // Site genelinde dış bağlantılar, yönlendirmeler, SEO ve HTTPS denetimleri
    await emit({ type: 'log', level: 'info', message: 'Site geneli teknik denetimler çalışıyor…' });
    const [linkFindings, siteSeoFindings, httpsFindings] = await Promise.all([
      auditLinks(summary.externalLinks.slice(0, 50), { userAgent: env.userAgent }),
      auditSiteSeo(summary.origin, env.userAgent),
      auditHttpToHttpsRedirect(summary.origin, env.userAgent),
    ]);

    for (const f of [...linkFindings, ...siteSeoFindings, ...httpsFindings]) {
      await saveFinding(prisma, scanId, null, summary.origin, f, emit);
    }

    // Lighthouse performans ve Core Web Vitals denetimi
    await emit({ type: 'log', level: 'info', message: 'Lighthouse performans analizi çalışıyor…' });
    try {
      const lh = await auditLighthouse(scan.url);
      for (const f of lh.findings) {
        await saveFinding(prisma, scanId, null, scan.url, f, emit);
      }
      await emit({
        type: 'log',
        level: 'info',
        message: `Lighthouse tamamlandı — Performans: ${lh.metrics.performance ?? '—'}, SEO: ${lh.metrics.seo ?? '—'}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await emit({ type: 'log', level: 'warn', message: `Lighthouse atlandı: ${msg}` });
    }

    // Faz 4: Sanal kullanıcı ajanları (6 profil, izole tarayıcı bağlamlarında paralel)
    await emit({ type: 'log', level: 'info', message: 'Sanal kullanıcı simülasyonu başlıyor…' });
    const llm = await createLlmProvider({
      ollamaUrl: env.ollamaUrl,
      ollamaModel: env.ollamaModel,
      llmApiKey: env.llmApiKey,
      llmApiBaseUrl: env.llmApiBaseUrl,
      llmApiModel: env.llmApiModel,
    });
    await emit({ type: 'log', level: 'info', message: `Karar motoru: ${llm.name}` });

    const personaRunIds = new Map<string, string>();
    const personaResults = await runPersonas({
      browser,
      startUrl: scan.url,
      userAgent: env.userAgent,
      llm,
      concurrency: 3,
      allowDestructive: env.allowDestructive,
      traceDir: scanStorageDir,
      onPersonaStart: async (profile) => {
        const run = await prisma.personaRun.create({
          data: { scanId, persona: profile.id, status: 'RUNNING', startedAt: new Date() },
        });
        personaRunIds.set(profile.id, run.id);
        await emit({ type: 'log', level: 'info', message: `Sanal kullanıcı başladı: ${profile.name}` });
      },
      onPersonaComplete: async (res) => {
        const runId = personaRunIds.get(res.personaId) ?? null;
        if (runId) {
          await prisma.personaRun.update({
            where: { id: runId },
            data: {
              status: res.error ? 'FAILED' : 'COMPLETED',
              steps: res.stepsExecuted,
              finishedAt: new Date(),
            },
          });
        }
        for (const f of res.findings) {
          collectedFindings.push({ finding: f, pageUrl: scan.url, personaId: res.personaId });
          await saveFinding(prisma, scanId, null, scan.url, f, emit, runId);
        }
        await emit({
          type: 'log',
          level: res.error ? 'warn' : 'info',
          message: `${res.personaName}: ${res.stepsExecuted} adım, ${res.findings.length} bulgu`,
        });
      },
    });
    await emit({
      type: 'log',
      level: 'info',
      message: `Sanal kullanıcı simülasyonu bitti (${personaResults.length} profil)`,
    });

    // Faz 5: Profil Tabanlı Adaptif Test ve Yeniden Sınama
    await emit({ type: 'log', level: 'info', message: 'Adaptif test döngüsü başlıyor…' });
    const adaptive = await runAdaptiveTesting({
      browser,
      origin: summary.origin,
      pageUrls: crawledUrls.length > 0 ? crawledUrls : [scan.url],
      initialFindings: collectedFindings,
      llm,
      userAgent: env.userAgent,
      allowDestructive: env.allowDestructive,
      log: (level, message) => emit({ type: 'log', level, message }),
    });
    for (const item of adaptive.findings) {
      await saveFinding(prisma, scanId, null, item.affectedPages[0] ?? scan.url, item.finding, emit);
    }
    await emit({
      type: 'log',
      level: 'info',
      message: `Adaptif test bitti: ${adaptive.scenariosExecuted} senaryo, ${adaptive.findings.length} tekil bulgu, ${adaptive.verifiedCount} doğrulama`,
    });

    // Faz 6: Kalite puanı (0–100) ve Playwright PDF rapor üretimi
    const allDbFindings = await prisma.finding.findMany({
      where: { scanId },
      include: { page: true },
    });
    const sortedFindings = sortFindingsByPriority(allDbFindings);
    const quality = computeQualityScore(sortedFindings);

    const dbPersonaRuns = await prisma.personaRun.findMany({
      where: { scanId },
      include: { _count: { select: { findings: true } } },
    });

    const pdfPath = join(scanStorageDir, 'report.pdf');
    try {
      await generateScanPdfReport(
        browser,
        {
          scanId,
          url: scan.url,
          createdAt: new Date().toLocaleString('tr-TR'),
          pagesScanned: summary.pagesScanned,
          score: quality.overall,
          categoryScores: quality.categories,
          personaRuns: dbPersonaRuns.map((r) => ({
            persona: r.persona,
            status: r.status,
            steps: r.steps,
            findingsCount: r._count.findings,
          })),
          findings: sortedFindings.map((f) => ({
            severity: f.severity,
            category: f.category,
            title: f.title,
            description: f.description,
            recommendation: f.recommendation,
            pageUrl: f.page?.url ?? null,
          })),
        },
        pdfPath,
      );
      await prisma.report.create({ data: { scanId, path: pdfPath } });
      await emit({ type: 'log', level: 'info', message: `PDF raporu oluşturuldu (puan: ${quality.overall}/100)` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await emit({ type: 'log', level: 'warn', message: `PDF üretimi atlandı: ${msg}` });
    }

    await prisma.scan.update({
      where: { id: scanId },
      data: { status: 'COMPLETED', score: quality.overall, finishedAt: new Date() },
    });
    await emit({ type: 'status', status: 'COMPLETED', message: 'Tarama tamamlandı' });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await prisma.scan.update({
      where: { id: scanId },
      data: { status: 'FAILED', finishedAt: new Date(), error: message },
    });
    await emit({ type: 'status', status: 'FAILED', message: `Tarama başarısız: ${message}` }).catch(
      () => {},
    );
    throw err;
  } finally {
    await browser?.close();
  }
}
