import assert from 'node:assert/strict';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { chromium, type Browser } from 'playwright';
import { auditPageAccessibility, auditPageVisual } from '../src/audits';

describe('Faz 3 — Görsel ve Erişilebilirlik Denetimleri', () => {
  let server: Server;
  let baseUrl: string;
  let browser: Browser;
  let tempDir: string;

  before(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'webizci-f3-'));

    server = createServer((req, res) => {
      if (req.url === '/buggy-visual') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
          <!doctype html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <title>Hatalı Görsel Test</title>
              <style>
                body { margin: 0; font-family: sans-serif; background: #fff; }
                #wide-box { width: 1800px; height: 60px; background: #eee; }
                #offscreen { position: absolute; left: 2200px; top: 100px; width: 100px; height: 40px; }
                #btn-a { position: absolute; left: 20px; top: 120px; width: 100px; height: 48px; }
                #btn-b { position: absolute; left: 40px; top: 130px; width: 100px; height: 48px; }
                #tiny-btn { position: absolute; left: 20px; top: 220px; width: 18px; height: 18px; padding: 0; }
                #tiny-text { margin-top: 260px; font-size: 9px; color: #ddd; background: #fff; }
              </style>
            </head>
            <body>
              <div id="wide-box">Çok geniş blok</div>
              <div id="offscreen">Ekran dışı</div>
              <button id="btn-a">Düğme A</button>
              <button id="btn-b">Düğme B</button>
              <button id="tiny-btn"></button>
              <p id="tiny-text">Çok küçük ve düşük kontrastlı metin</p>
              <input type="text" id="unlabeled-input">
            </body>
          </html>
        `);
        return;
      }

      if (req.url === '/clean-visual') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
          <!doctype html>
          <html lang="tr">
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <title>Temiz Görsel ve Erişilebilir Sayfa</title>
              <style>
                body { margin: 16px; font-family: sans-serif; font-size: 16px; color: #111; background: #fff; }
                button { min-width: 48px; min-height: 48px; padding: 12px 20px; font-size: 16px; }
              </style>
            </head>
            <body>
              <main>
                <h1>Temiz Başlık</h1>
                <p>Okunabilir ve yüksek kontrastlı paragraf metni.</p>
                <button type="button">Kaydet</button>
              </main>
            </body>
          </html>
        `);
        return;
      }

      res.writeHead(404);
      res.end();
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
    await rm(tempDir, { recursive: true, force: true });
  });

  it('Yatay taşma, ekran dışı öğe, örtüşme, küçük dokunma hedefi, küçük yazı ve highlight ekran görüntüsünü üretir', async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${baseUrl}/buggy-visual`, { waitUntil: 'load' });

    const { findings, screenshots } = await auditPageVisual(page, {
      screenshotDir: tempDir,
      filePrefix: 'buggy',
    });
    await context.close();

    const titles = findings.map((f) => f.title);

    assert.equal(screenshots.length, 3, '3 viewport (desktop/tablet/mobile) ekran görüntüsü olmalı');
    assert.ok(titles.some((t) => t.includes('Yatay taşma')), `Taşma yok: ${titles}`);
    assert.ok(titles.some((t) => t.includes('Ekran dışında')), `Ekran dışı yok: ${titles}`);
    assert.ok(titles.some((t) => t.includes('öğe örtüşmesi')), `Örtüşme yok: ${titles}`);
    assert.ok(titles.some((t) => t.includes('Küçük dokunma hedefleri')), `Dokunma hedefi yok: ${titles}`);
    assert.ok(titles.some((t) => t.includes('küçük yazı boyutu')), `Küçük yazı yok: ${titles}`);

    // İşaretlenmiş (highlight) ekran görüntüsü gerçekten diske yazılmış mı?
    const hlEvidence = findings
      .flatMap((f) => f.evidence ?? [])
      .find((e) => e.type === 'SCREENSHOT' && e.path?.includes('-highlight.png'));
    assert.ok(hlEvidence?.path, 'Highlight ekran görüntüsü kanıtı bulunamadı');
    const info = await stat(hlEvidence.path);
    assert.ok(info.size > 1000, 'Highlight PNG dosyası boş olmamalı');
  });

  it('axe-core WCAG 2.1 AA ihlallerini yakalar', async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${baseUrl}/buggy-visual`, { waitUntil: 'load' });

    const findings = await auditPageAccessibility(page);
    await context.close();

    assert.ok(findings.length >= 2, `En az 2 WCAG ihlali bekleniyordu, bulunan: ${findings.length}`);
    assert.ok(findings.every((f) => f.category === 'ACCESSIBILITY'));
    assert.ok(findings.every((f) => f.recommendation.includes('http')));
  });

  it('Temiz sayfada görsel veya WCAG ihlali üretmez', async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${baseUrl}/clean-visual`, { waitUntil: 'load' });

    const a11y = await auditPageAccessibility(page);
    const visual = await auditPageVisual(page);
    await context.close();

    assert.equal(a11y.length, 0, `Beklenmeyen a11y bulgusu: ${a11y.map((f) => f.title)}`);
    assert.equal(visual.findings.length, 0, `Beklenmeyen görsel bulgu: ${visual.findings.map((f) => f.title)}`);
  });
});
