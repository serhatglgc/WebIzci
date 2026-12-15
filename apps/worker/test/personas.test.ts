import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { chromium, type Browser } from 'playwright';
import { NullLlmProvider } from '../src/llm';
import {
  ALL_PERSONA_IDS,
  checkActionSafety,
  replayTrace,
  runPersonas,
} from '../src/personas';

describe('Faz 4 — Sanal Kullanıcı Ajanları', () => {
  let server: Server;
  let baseUrl: string;
  let browser: Browser;
  let tempDir: string;
  let destructiveClicked = false;

  before(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'webizci-f4-'));

    server = createServer((req, res) => {
      if (req.url === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
          <!doctype html>
          <html lang="tr">
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <title>Etkileşimli Test Sitesi</title>
              <style>
                button:focus, a:focus, input:focus { outline: none; box-shadow: none; }
              </style>
            </head>
            <body>
              <h1>Demo Uygulama</h1>
              <nav>
                <a id="nav-about" href="/about">Hakkımızda</a>
                <button id="btn-delete" onclick="fetch('/api/delete')">Hesabı Sil</button>
                <button id="btn-pay" onclick="fetch('/api/pay')">Ödeme Yap</button>
              </nav>
              <form id="contact-form" novalidate onsubmit="event.preventDefault(); submitForm();">
                <input id="email-input" type="email" name="email" placeholder="E-posta">
                <button id="btn-submit" type="submit">Gönder</button>
              </form>
              <script>
                function submitForm() {
                  const val = document.getElementById('email-input').value;
                  if (!val || !val.includes('@')) {
                    fetch('/api/submit-error');
                    throw new Error('Geçersiz e-posta işlenemedi');
                  }
                }
              </script>
            </body>
          </html>
        `);
        return;
      }

      if (req.url === '/about') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
          <!doctype html>
          <html lang="tr">
            <head><title>Hakkımızda</title></head>
            <body>
              <h1>Hakkımızda</h1>
              <a id="nav-home" href="/">Ana Sayfa</a>
            </body>
          </html>
        `);
        return;
      }

      if (req.url === '/api/delete' || req.url === '/api/pay') {
        destructiveClicked = true;
        res.writeHead(200);
        res.end('ok');
        return;
      }

      if (req.url === '/api/submit-error') {
        res.writeHead(500);
        res.end('Internal Error');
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

  it('Güvenlik kısıtı yıkıcı eylemleri engeller, izinli modda geçişe izin verir', () => {
    const deleteBtn = {
      index: 0,
      tag: 'button',
      role: null,
      type: 'button',
      text: 'Hesabı Sil',
      placeholder: null,
      href: null,
      selector: '#btn-delete',
      disabled: false,
      required: false,
    };
    const payBtn = { ...deleteBtn, text: 'Ödeme Yap', selector: '#btn-pay' };
    const safeLink = { ...deleteBtn, tag: 'a', text: 'Hakkımızda', selector: '#nav-about' };

    assert.equal(checkActionSafety(deleteBtn, false).allowed, false);
    assert.equal(checkActionSafety(payBtn, false).allowed, false);
    assert.equal(checkActionSafety(safeLink, false).allowed, true);
    assert.equal(checkActionSafety(deleteBtn, true).allowed, true);
  });

  it('6 sanal kullanıcı profili paralel çalışır, yıkıcı düğmelere tıklamaz, bulgu ve iz üretir', async () => {
    destructiveClicked = false;
    const results = await runPersonas({
      browser,
      startUrl: `${baseUrl}/`,
      userAgent: 'WebIzciTest/0.1',
      llm: new NullLlmProvider(),
      personas: ALL_PERSONA_IDS,
      concurrency: 3,
      allowDestructive: false,
      traceDir: tempDir,
    });

    assert.equal(results.length, 6);
    assert.equal(destructiveClicked, false, 'Yıkıcı eylemler (sil/ödeme) tetiklenmemeli');

    for (const r of results) {
      assert.equal(r.error, null, `${r.personaId} hata verdi: ${r.error}`);
      assert.ok(r.stepsExecuted > 0, `${r.personaId} hiç adım atmadı`);
      assert.ok(r.tracePath, `${r.personaId} iz dosyası oluşmadı`);
      const saved = JSON.parse(await readFile(r.tracePath, 'utf-8'));
      assert.equal(saved.persona, r.personaId);
      assert.ok(Array.isArray(saved.trace));
    }

    // Dikkatsiz profil geçersiz form girişiyle JS/API hatasını yakalamalı
    const careless = results.find((r) => r.personaId === 'careless')!;
    assert.ok(
      careless.findings.some((f) => f.title.includes('Yakalanmamış JavaScript') || f.title.includes('API')),
      `Dikkatsiz profil form hatasını yakalamadı: ${careless.findings.map((f) => f.title)}`,
    );

    // Klavye profili eksik odak göstergesini (outline: none) yakalamalı
    const keyboard = results.find((r) => r.personaId === 'keyboard')!;
    assert.ok(
      keyboard.findings.some((f) => f.title.includes('odak göstergesi')),
      `Klavye profili eksik focus ring yakalamadı: ${keyboard.findings.map((f) => f.title)}`,
    );

    // Kaydedilmiş izin tekrar oynatılması (replayTrace)
    const novice = results.find((r) => r.personaId === 'novice')!;
    const replayCtx = await browser.newContext();
    const replayPage = await replayCtx.newPage();
    const replay = await replayTrace(replayPage, `${baseUrl}/`, novice.trace);
    await replayCtx.close();
    assert.ok(replay.executed > 0, 'İz tekrar oynatılamadı');
  });
});
