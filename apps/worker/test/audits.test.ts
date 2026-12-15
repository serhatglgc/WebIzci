import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { chromium, type Browser } from 'playwright';
import {
  attachRuntimeCollector,
  auditLinks,
  auditPageSecurity,
  auditPageSeo,
  auditSiteSeo,
} from '../src/audits';
import { normalizeUrl } from '../src/crawler/url';

/**
 * Faz 2 kabul testi: her teknik denetim modülünü bilerek hata yerleştirilmiş (seeded-bug)
 * yerel test sunucusuna karşı doğrular.
 */
describe('Faz 2 — Teknik Denetim Modülleri', () => {
  let server: Server;
  let baseUrl: string;
  let browser: Browser;

  before(async () => {
    server = createServer((req, res) => {
      const url = req.url ?? '/';

      if (url === '/buggy') {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Set-Cookie': 'session_token=xyz123; Path=/',
        });
        res.end(`
          <!doctype html>
          <html>
            <head>
              <script src="/fake.js"></script>
            </head>
            <body>
              <h1>İlk Başlık</h1>
              <h1>İkinci Başlık</h1>
              <img src="/logo.png">
              <script>
                localStorage.setItem('auth_token', 'secret-jwt');
                console.error('Seeded konsol hatası');
                fetch('/api/broken');
                setTimeout(() => { throw new Error('Seeded yakalanmamış hata'); }, 10);
              </script>
            </body>
          </html>
        `);
        return;
      }

      if (url === '/clean') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
          <!doctype html>
          <html lang="tr">
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <title>Webİzci Temiz Test Sayfası</title>
              <meta name="description" content="Bu sayfa tüm temel SEO kontrollerinden geçmek için hazırlanmıştır.">
              <link rel="canonical" href="${baseUrl}/clean">
            </head>
            <body>
              <h1>Temiz Sayfa</h1>
              <img src="/ok.png" alt="Örnek görsel">
            </body>
          </html>
        `);
        return;
      }

      // Uzantı ↔ Content-Type uyuşmazlığı (.js dosyası text/html olarak sunuluyor)
      if (url === '/fake.js') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end('/* not html */');
        return;
      }

      if (url === '/ok.png' || url === '/logo.png') {
        res.writeHead(200, { 'Content-Type': 'image/png' });
        res.end(Buffer.alloc(0));
        return;
      }

      if (url === '/api/broken') {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'boom' }));
        return;
      }

      if (url === '/broken-404') {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }

      // 3 atlamalı yönlendirme zinciri
      if (url === '/hop-1') {
        res.writeHead(302, { Location: '/hop-2' });
        res.end();
        return;
      }
      if (url === '/hop-2') {
        res.writeHead(302, { Location: '/hop-3' });
        res.end();
        return;
      }
      if (url === '/hop-3') {
        res.writeHead(302, { Location: '/clean' });
        res.end();
        return;
      }

      // Yönlendirme döngüsü
      if (url === '/loop-a') {
        res.writeHead(302, { Location: '/loop-b' });
        res.end();
        return;
      }
      if (url === '/loop-b') {
        res.writeHead(302, { Location: '/loop-a' });
        res.end();
        return;
      }

      res.writeHead(404);
      res.end('Not Found');
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    assert(addr && typeof addr === 'object');
    baseUrl = `http://127.0.0.1:${addr.port}`;
    browser = await chromium.launch({ headless: true });
  });

  after(async () => {
    await browser.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('URL normalleştirme /index.html ve sondaki / işaretini tekilleştirir', () => {
    assert.equal(normalizeUrl('https://ornek.com/index.html#bolum'), 'https://ornek.com/');
    assert.equal(normalizeUrl('https://ornek.com/hakkimizda/'), 'https://ornek.com/hakkimizda');
    assert.equal(normalizeUrl('mailto:test@ornek.com'), null);
  });

  it('Kırık bağlantı, uzun yönlendirme zinciri ve yönlendirme döngüsünü yakalar', async () => {
    const findings = await auditLinks(
      [`${baseUrl}/broken-404`, `${baseUrl}/hop-1`, `${baseUrl}/loop-a`, `${baseUrl}/clean`],
      { userAgent: 'WebIzciTest/0.1' },
    );
    const titles = findings.map((f) => f.title);

    assert.ok(titles.some((t) => t.includes('404')), `404 bulunamadı: ${titles}`);
    assert.ok(titles.some((t) => t.includes('yönlendirme zinciri')), `Zincir bulunamadı: ${titles}`);
    assert.ok(titles.some((t) => t.includes('Yönlendirme döngüsü')), `Döngü bulunamadı: ${titles}`);
  });

  it('Hatalı sayfada runtime, güvenlik, çerez, depolama ve SEO hatalarını yakalar', async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const runtime = attachRuntimeCollector(page);

    const response = await page.goto(`${baseUrl}/buggy`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(100);
    runtime.detach();

    const runtimeFindings = runtime.getFindings(page.url());
    const securityFindings = await auditPageSecurity(page, response);
    const seoFindings = await auditPageSeo(page);
    await context.close();

    const all = [...runtimeFindings, ...securityFindings, ...seoFindings];
    const titles = all.map((f) => f.title);

    // Runtime
    assert.ok(titles.some((t) => t.includes('Yakalanmamış JavaScript')), `pageerror yok: ${titles}`);
    assert.ok(titles.some((t) => t.includes('Konsol JavaScript')), `console error yok: ${titles}`);
    assert.ok(titles.some((t) => t.includes('Başarısız API isteği')), `API 500 yok: ${titles}`);
    assert.ok(titles.some((t) => t.includes('Content-Type uyuşmazlığı')), `MIME uyuşmazlığı yok: ${titles}`);

    // Güvenlik, çerez, depolama
    assert.ok(titles.some((t) => t.includes('HTTPS')), `HTTPS uyarısı yok: ${titles}`);
    assert.ok(titles.some((t) => t.includes('çerez bayrakları eksik')), `Çerez bulgusu yok: ${titles}`);
    assert.ok(titles.some((t) => t.includes('localStorage')), `localStorage bulgusu yok: ${titles}`);

    // SEO & Mobil
    assert.ok(titles.some((t) => t.includes('<title>')), `Title bulgusu yok: ${titles}`);
    assert.ok(titles.some((t) => t.includes('Meta açıklama')), `Meta desc bulgusu yok: ${titles}`);
    assert.ok(titles.some((t) => t.includes('Birden fazla <h1>')), `H1 bulgusu yok: ${titles}`);
    assert.ok(titles.some((t) => t.includes('Canonical')), `Canonical bulgusu yok: ${titles}`);
    assert.ok(titles.some((t) => t.includes('Alt metni eksik')), `Img alt bulgusu yok: ${titles}`);
    assert.ok(titles.some((t) => t.includes('viewport')), `Viewport bulgusu yok: ${titles}`);

    // Her bulguda çözüm önerisi ve kanıt olmalı
    for (const f of all) {
      assert.ok(f.recommendation.length > 0, `Öneri boş: ${f.title}`);
    }
  });

  it('Temiz sayfada SEO ve runtime hatası üretmez', async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const runtime = attachRuntimeCollector(page);

    await page.goto(`${baseUrl}/clean`, { waitUntil: 'networkidle' });
    runtime.detach();

    assert.equal(runtime.getFindings(page.url()).length, 0);
    assert.equal((await auditPageSeo(page)).length, 0);
    await context.close();
  });

  it('Eksik robots.txt ve sitemap.xml dosyalarını tespit eder', async () => {
    const findings = await auditSiteSeo(baseUrl, 'WebIzciTest/0.1');
    const titles = findings.map((f) => f.title);

    assert.ok(titles.some((t) => t.includes('robots.txt')));
    assert.ok(titles.some((t) => t.includes('sitemap.xml')));
  });
});
