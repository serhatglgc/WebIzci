import type { BrowserContext, Page, Response } from 'playwright';
import { attachRuntimeCollector, auditPageSecurity, auditPageSeo, type AuditFinding } from '../audits';
import { loadRobots } from './robots';
import { isCrawlable, normalizeUrl } from './url';

export interface PageResult {
  url: string;
  depth: number;
  statusCode: number | null;
  contentType: string | null;
  title: string | null;
  loadTimeMs: number | null;
  error: string | null;
}

export interface PageAuditContext {
  result: PageResult;
  findings: AuditFinding[];
  page: Page;
  response: Response | null;
}

export interface CrawlOptions {
  context: BrowserContext;
  startUrl: string;
  maxPages: number;
  maxDepth: number;
  delayMs: number;
  timeoutMs: number;
  userAgent: string;
  runAudits?: boolean;
  shouldStop?: () => Promise<boolean> | boolean;
  onPage: (ctx: PageAuditContext, counts: { scanned: number; found: number }) => Promise<void>;
  log: (level: 'info' | 'warn' | 'error', message: string) => Promise<unknown> | void;
}

export interface CrawlSummary {
  origin: string;
  pagesScanned: number;
  pagesFound: number;
  externalLinks: string[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Genişlik öncelikli (BFS) site içi tarayıcı.
 * - Yalnızca başlangıç adresiyle aynı kökene (origin) ait sayfaları gezer
 * - robots.txt kurallarına ve Crawl-delay değerine uyar
 * - Her sayfada teknik denetim modüllerini (runtime, güvenlik, SEO) çalıştırır
 * - Dış bağlantıları ve dosya bağlantılarını sonradan kontrol edilmek üzere toplar
 */
export async function crawl(opts: CrawlOptions): Promise<CrawlSummary> {
  const start = normalizeUrl(opts.startUrl);
  if (!start) throw new Error(`Geçersiz başlangıç adresi: ${opts.startUrl}`);
  let origin = new URL(start).origin;

  const robots = await loadRobots(origin, opts.userAgent);
  const delayMs = Math.max(opts.delayMs, robots.crawlDelayMs ?? 0);
  const runAudits = opts.runAudits ?? true;

  const queue: { url: string; depth: number }[] = [{ url: start, depth: 0 }];
  const seen = new Set<string>([start]);
  const externalLinks = new Set<string>();
  let scanned = 0;

  const page = await opts.context.newPage();
  try {
    while (queue.length > 0 && scanned < opts.maxPages) {
      if (opts.shouldStop && (await opts.shouldStop())) {
        await opts.log('info', 'Tarama iptal edildiği için durduruldu.');
        break;
      }
      const { url, depth } = queue.shift()!;

      if (!robots.isAllowed(url)) {
        await opts.log('info', `robots.txt nedeniyle atlandı: ${url}`);
        continue;
      }

      const result: PageResult = {
        url,
        depth,
        statusCode: null,
        contentType: null,
        title: null,
        loadTimeMs: null,
        error: null,
      };
      let links: string[] = [];
      let response: Response | null = null;
      const findings: AuditFinding[] = [];

      const runtime = runAudits ? attachRuntimeCollector(page) : null;
      const startedAt = Date.now();
      try {
        response = await page.goto(url, {
          waitUntil: 'domcontentloaded',
          timeout: opts.timeoutMs,
        });
        result.loadTimeMs = Date.now() - startedAt;
        result.statusCode = response?.status() ?? null;
        result.contentType = response?.headers()['content-type'] ?? null;

        // Başlangıç adresi başka bir kökene yönlendirdiyse (ör. http → https, www) onu esas al
        if (depth === 0) origin = new URL(page.url()).origin;

        const isHtml = result.contentType?.includes('text/html') ?? false;
        if (isHtml) {
          // Asenkron XHR/konsol hatalarının tamamlanması için kısa bekleme
          if (runAudits) {
            await page.waitForLoadState('networkidle', { timeout: 3_000 }).catch(() => {});
          }
          result.title = (await page.title()) || null;
          links = await page.$$eval('a[href]', (as) =>
            as.map((a) => (a as HTMLAnchorElement).href),
          );

          if (runAudits) {
            const [secFindings, seoFindings] = await Promise.all([
              auditPageSecurity(page, response),
              auditPageSeo(page),
            ]);
            findings.push(...secFindings, ...seoFindings);
          }
        }
      } catch (err) {
        result.loadTimeMs = Date.now() - startedAt;
        result.error = err instanceof Error ? err.message.split('\n')[0] : String(err);
      } finally {
        if (runtime) {
          runtime.detach();
          findings.push(...runtime.getFindings(page.url() || url));
        }
      }

      // Bağlantıları iç (kuyruk) ve dış/kaynak olarak ayır
      for (const href of links) {
        const next = normalizeUrl(href, url);
        if (!next) continue;
        if (isCrawlable(next, origin)) {
          if (depth < opts.maxDepth && !seen.has(next)) {
            seen.add(next);
            queue.push({ url: next, depth: depth + 1 });
          }
        } else {
          externalLinks.add(next);
        }
      }

      scanned++;
      await opts.onPage({ result, findings, page, response }, { scanned, found: seen.size });

      if (queue.length > 0 && scanned < opts.maxPages) await sleep(delayMs);
    }
  } finally {
    await page.close();
  }

  await opts.log('info', `Tarama bitti: ${scanned} sayfa tarandı, ${seen.size} sayfa keşfedildi`);
  return {
    origin,
    pagesScanned: scanned,
    pagesFound: seen.size,
    externalLinks: [...externalLinks],
  };
}
