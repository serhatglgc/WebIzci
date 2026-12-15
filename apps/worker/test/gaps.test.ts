import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { compareScans } from '@webizci/shared';
import { chromium, type Browser } from 'playwright';
import { computePriorityFromComponents } from '../src/adaptive';
import { auditPageSeo, checkUrlWithRedirects } from '../src/audits';
import { maskSensitiveData, maskSensitiveText } from '../src/reporting';

describe('Ek Kontroller (Görev 21, 26, 28, 42, 50)', () => {
  let server: Server;
  let baseUrl: string;
  let browser: Browser;
  let flakyCount = 0;

  before(async () => {
    server = createServer((req, res) => {
      if (req.url === '/flaky') {
        flakyCount++;
        if (flakyCount === 1) {
          // İlk denemede zaman aşımını tetikle
          setTimeout(() => {
            if (!res.writableEnded) {
              res.writeHead(200);
              res.end('late');
            }
          }, 800);
          return;
        }
        res.writeHead(200);
        res.end('ok');
        return;
      }

      if (req.url === '/decorative-img') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html>
          <html lang="tr">
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <title>Dekoratif Görsel Test Sayfası</title>
              <meta name="description" content="Boş alt ile eksik alt ayrımı.">
              <link rel="canonical" href="/decorative-img">
            </head>
            <body>
              <h1>Test</h1>
              <img src="/a.png" alt="">
              <img src="/b.png">
            </body>
          </html>`);
        return;
      }

      res.writeHead(200, { 'Content-Type': 'image/png' });
      res.end(Buffer.alloc(0));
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

  it('Görev 42: H=0.5, P=0.5, Ö=1, K=0.25 girdileri 0.575 sonucunu verir', () => {
    assert.equal(computePriorityFromComponents(0.5, 0.5, 1, 0.25), 0.575);
  });

  it('Görev 28: E-posta, Bearer token, JWT ve parola değerleri kanıtlarda maskelenir', () => {
    const masked = maskSensitiveText(
      'Kullanıcı serhatglgc@gmail.com Authorization: Bearer abc123xyz password=gizlisifre',
    );
    assert.ok(!masked.includes('serhatglgc@gmail.com'));
    assert.ok(!masked.includes('abc123xyz'));
    assert.ok(!masked.includes('gizlisifre'));

    const obj = maskSensitiveData({
      email: 'test@ornek.com',
      nested: { password: 'secret', ok: 'normal' },
    });
    assert.equal(obj.email, '[MASKED_EMAIL]');
    assert.equal(obj.nested.password, '[MASKED]');
    assert.equal(obj.nested.ok, 'normal');
  });

  it('Görev 21: Geçici zaman aşımı 1 kez yeniden denenip başarılı olursa kalıcı hata sayılmaz', async () => {
    flakyCount = 0;
    const res = await checkUrlWithRedirects(`${baseUrl}/flaky`, {
      userAgent: 'WebIzciTest/0.1',
      timeoutMs: 250,
    });
    assert.equal(res.retried, true);
    assert.equal(res.statusCode, 200);
    assert.equal(res.error, null);
  });

  it('Görev 26: Dekoratif alt="" geçerli sayılır, yalnızca alt niteliği eksik görsel raporlanır', async () => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(`${baseUrl}/decorative-img`, { waitUntil: 'load' });
    const findings = await auditPageSeo(page);
    await ctx.close();

    const altFinding = findings.find((f) => f.title.includes('Alt metni eksik'));
    assert.ok(altFinding, 'Eksik alt bulgusu üretilmeli');
    assert.ok(altFinding.title.includes('1 adet'), `Yalnızca 1 görsel raporlanmalıydı: ${altFinding.title}`);
  });

  it('Görev 50: Sürüm karşılaştırması yeni, devam eden, giderilen ve kapsam dışı bulguları ayırır', () => {
    const diff = compareScans({
      currentScanId: 'scan-2',
      previousScanId: 'scan-1',
      previousCreatedAt: '2026-12-15T10:00:00.000Z',
      currentScore: 85,
      previousScore: 70,
      currentPageUrls: ['https://ornek.com/', 'https://ornek.com/urun'],
      previousFindings: [
        { id: '1', category: 'SEO', severity: 'MEDIUM', title: 'Meta açıklama eksik', selector: null, pageUrl: 'https://ornek.com/' },
        { id: '2', category: 'BROKEN_LINK', severity: 'HIGH', title: 'Kırık bağlantı', selector: null, pageUrl: 'https://ornek.com/urun' },
        { id: '3', category: 'VISUAL', severity: 'LOW', title: 'Küçük yazı', selector: '.p', pageUrl: 'https://ornek.com/eski-sayfa' },
      ],
      currentFindings: [
        { id: '4', category: 'SEO', severity: 'MEDIUM', title: 'Meta açıklama eksik', selector: null, pageUrl: 'https://ornek.com/' },
        { id: '5', category: 'SECURITY', severity: 'HIGH', title: 'HSTS eksik', selector: null, pageUrl: 'https://ornek.com/' },
      ],
    });

    assert.equal(diff.scoreDelta, 15);
    assert.equal(diff.added.length, 1);
    assert.equal(diff.persisting.length, 1);
    assert.equal(diff.fixed.length, 1);
    assert.equal(diff.outOfScope.length, 1);
    assert.equal(diff.outOfScope[0].pageUrl, 'https://ornek.com/eski-sayfa');
  });
});
