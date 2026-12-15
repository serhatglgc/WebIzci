// Veritabanı/Redis olmadan tarayıcı modülünü dener: npx tsx scripts/crawl-smoke.ts https://example.com
import { chromium } from 'playwright';
import { crawl } from '../src/crawler/crawler';

async function main() {
  const startUrl = process.argv[2] ?? 'https://example.com';
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ userAgent: 'WebIzciBot/0.1' });
  try {
    await crawl({
      context,
      startUrl,
      maxPages: Number(process.argv[3] ?? 5),
      maxDepth: 2,
      delayMs: 300,
      timeoutMs: 20_000,
      userAgent: 'WebIzciBot/0.1',
      log: (level, msg) => console.log(`[${level}] ${msg}`),
      onPage: async ({ result: r, findings }, c) =>
        console.log(
          `${c.scanned}/${c.found}  ${r.statusCode ?? 'ERR'}  ${r.loadTimeMs}ms  d${r.depth}  [${findings.length} bulgu]  ${r.url}  ${r.title ?? ''}${r.error ? '  ' + r.error : ''}`,
        ),
    });
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
