import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { chromium, type Browser } from 'playwright';
import {
  BudgetTracker,
  computeAreaPriority,
  deduplicateFindings,
  rankAreas,
  runAdaptiveTesting,
  type AreaStats,
} from '../src/adaptive';
import type { AuditFinding } from '../src/audits';
import { NullLlmProvider } from '../src/llm';

describe('Faz 5 — Profil Tabanlı Adaptif Test Algoritması', () => {
  let server: Server;
  let baseUrl: string;
  let browser: Browser;

  before(async () => {
    server = createServer((req, res) => {
      if (req.url === '/clean') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
          <!doctype html>
          <html lang="tr">
            <head><title>Temiz Sayfa</title></head>
            <body><h1>Temiz</h1><a href="/buggy-form">Forma Git</a></body>
          </html>
        `);
        return;
      }

      if (req.url === '/buggy-form') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
          <!doctype html>
          <html lang="tr">
            <head><title>Hatalı Form</title></head>
            <body>
              <h1>Kayıt</h1>
              <form novalidate onsubmit="event.preventDefault(); send();">
                <input id="email" type="email" placeholder="E-posta">
                <button id="send-btn" type="submit">Gönder</button>
              </form>
              <script>
                function send() {
                  fetch('/api/fail');
                  throw new Error('Adaptif senaryo tarafından yakalanan form hatası');
                }
              </script>
            </body>
          </html>
        `);
        return;
      }

      if (req.url === '/api/fail') {
        res.writeHead(500);
        res.end('fail');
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
  });

  it('Öncelik formülü hata yoğunluğu, profil çeşitliliği ve önem derecesi yüksek alanı öne alır', () => {
    const sampleFinding: AuditFinding = {
      category: 'TECHNICAL',
      severity: 'CRITICAL',
      title: 'Kritik Hata',
      description: 'desc',
      recommendation: 'rec',
    };

    const buggyArea: AreaStats = {
      url: 'https://ornek.com/buggy',
      visits: 1,
      findings: [sampleFinding, sampleFinding, sampleFinding],
      personasTested: new Set(['novice', 'careless']),
      personasWithFindings: new Set(['novice', 'careless']),
    };

    const cleanArea: AreaStats = {
      url: 'https://ornek.com/clean',
      visits: 1,
      findings: [],
      personasTested: new Set(['novice']),
      personasWithFindings: new Set(),
    };

    const ranked = rankAreas([cleanArea, buggyArea]);
    assert.equal(ranked[0].url, 'https://ornek.com/buggy');
    assert.ok(ranked[0].score > ranked[1].score);

    const p = computeAreaPriority(buggyArea, 3);
    assert.ok(p.score > 0.7 && p.score <= 1);
  });

  it('Bulgu tekilleştirme farklı sayfa ve profillerdeki aynı hatayı birleştirir', () => {
    const f1: AuditFinding = {
      category: 'TECHNICAL',
      severity: 'HIGH',
      title: '[Dikkatsiz Kullanıcı] Yakalanmamış JavaScript hatası',
      description: 'Hata A',
      recommendation: 'Düzelt',
      selector: '#send-btn',
    };
    const f2: AuditFinding = {
      ...f1,
      title: '[Acemi Kullanıcı] Yakalanmamış JavaScript hatası',
    };

    const dedup = deduplicateFindings([
      { finding: f1, pageUrl: 'https://ornek.com/p1', personaId: 'careless', verifiedCount: 1 },
      { finding: f2, pageUrl: 'https://ornek.com/p2', personaId: 'novice', verifiedCount: 1 },
    ]);

    assert.equal(dedup.length, 1);
    assert.equal(dedup[0].occurrences, 2);
    assert.equal(dedup[0].affectedPages.length, 2);
    assert.equal(dedup[0].personas.length, 2);
    assert.ok(dedup[0].finding.description.includes('2 farklı profille doğrulandı'));
  });

  it('Bütçe denetleyicisi adım ve LLM çağrı sınırlarını uygular', () => {
    const budget = new BudgetTracker({
      maxSteps: 2,
      maxDurationMs: 10_000,
      maxLlmCalls: 1,
      maxIterations: 2,
    });
    assert.equal(budget.canRunStep(), true);
    assert.equal(budget.canCallLlm(), true);
    budget.consumeLlmCall();
    assert.equal(budget.canCallLlm(), false);
    budget.consumeStep(2);
    assert.equal(budget.canRunStep(), false);
    assert.equal(budget.getUsage().exhaustedReason, 'adım limiti');
  });

  it('Adaptif motor hatalı sayfayı önceliklendirir, senaryo yürütür ve farklı profille doğrular', async () => {
    const seedFinding: AuditFinding = {
      category: 'TECHNICAL',
      severity: 'HIGH',
      title: 'Ön hata',
      description: 'Form alanında hata',
      recommendation: 'Kontrol et',
    };

    const result = await runAdaptiveTesting({
      browser,
      origin: baseUrl,
      pageUrls: [`${baseUrl}/clean`, `${baseUrl}/buggy-form`],
      initialFindings: [
        { finding: seedFinding, pageUrl: `${baseUrl}/buggy-form`, personaId: 'novice' },
      ],
      llm: new NullLlmProvider(),
      userAgent: 'WebIzciTest/0.1',
      budget: { maxSteps: 12, maxIterations: 2, maxDurationMs: 30_000, maxLlmCalls: 2 },
    });

    assert.ok(result.scenariosExecuted >= 1, 'En az 1 adaptif senaryo yürütülmeli');
    assert.equal(result.areaPriorities[0].url, `${baseUrl}/buggy-form`);
    assert.ok(result.findings.length >= 1, 'Adaptif senaryo form hatasını yakalamalı');
    assert.ok(result.verifiedCount >= 1, 'Bulgu ikinci bir profille yeniden sınanıp doğrulanmalı');
    assert.ok(result.budgetUsage.stepsUsed <= 12, 'Adım bütçesi aşılmamalı');
  });
});
