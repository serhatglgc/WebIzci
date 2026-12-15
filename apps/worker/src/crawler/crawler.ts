import type { BrowserContext } from 'playwright';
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

export interface CrawlOptions {
  context: BrowserContext;
  startUrl: string;
  maxPages: number;
  maxDepth: number;
  delayMs: number;
  timeoutMs: number;
  userAgent: string;
  onPage: (result: PageResult, counts: { scanned: number; found: number }) => Promise<void>;
  log: (level: 'info' | 'warn' | 'error', message: string) => Promise<unknown> | void;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Genişlik öncelikli (BFS) site içi tarayıcı.
 * - Yalnızca başlangıç adresiyle aynı kökene (origin) ait sayfaları gezer
 * - robots.txt kurallarına ve Crawl-delay değerine uyar
 * - Sayfa ve derinlik limitlerini uygular
 */
export async function crawl(opts: CrawlOptions): Promise<void> {
  const start = normalizeUrl(opts.startUrl);
  if (!start) throw new Error(`Geçersiz başlangıç adresi: ${opts.startUrl}`);
  let origin = new URL(start).origin;

  const robots = await loadRobots(origin, opts.userAgent);
  const delayMs = Math.max(opts.delayMs, robots.crawlDelayMs ?? 0);

  const queue: { url: string; depth: number }[] = [{ url: start, depth: 0 }];
  const seen = new Set<string>([start]);
  let scanned = 0;

  const page = await opts.context.newPage();
  try {
    while (queue.length > 0 && scanned < opts.maxPages) {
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

      const startedAt = Date.now();
      try {
        const response = await page.goto(url, {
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
          result.title = (await page.title()) || null;
          if (depth < opts.maxDepth) {
            links = await page.$$eval('a[href]', (as) =>
              as.map((a) => (a as HTMLAnchorElement).href),
            );
          }
        }
      } catch (err) {
        result.loadTimeMs = Date.now() - startedAt;
        result.error = err instanceof Error ? err.message.split('\n')[0] : String(err);
      }

      // Yeni bağlantıları kuyruğa ekle
      for (const href of links) {
        const next = normalizeUrl(href, url);
        if (!next || seen.has(next) || !isCrawlable(next, origin)) continue;
        seen.add(next);
        queue.push({ url: next, depth: depth + 1 });
      }

      scanned++;
      await opts.onPage(result, { scanned, found: seen.size });

      if (queue.length > 0 && scanned < opts.maxPages) await sleep(delayMs);
    }
  } finally {
    await page.close();
  }

  await opts.log('info', `Tarama bitti: ${scanned} sayfa tarandı, ${seen.size} sayfa keşfedildi`);
}
