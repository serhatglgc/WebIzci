import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { computeQualityScore, sortFindingsByPriority } from '@webizci/shared';
import { chromium, type Browser } from 'playwright';
import { enrichRecommendation, generateScanPdfReport } from '../src/reporting';

describe('Faz 6 — Puanlama, Önceliklendirme ve PDF Raporlama', () => {
  let browser: Browser;
  let tempDir: string;

  before(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'webizci-f6-'));
    browser = await chromium.launch({ headless: true });
  });

  after(async () => {
    await browser.close();
    await rm(tempDir, { recursive: true, force: true });
  });

  it('Kalite puanı formülü 0–100 aralığında ve kategori ağırlıklı çalışır', () => {
    const clean = computeQualityScore([]);
    assert.equal(clean.overall, 100);

    const withBugs = computeQualityScore([
      { category: 'SECURITY', severity: 'CRITICAL' },
      { category: 'PERFORMANCE', severity: 'HIGH' },
      { category: 'SEO', severity: 'LOW' },
    ]);
    assert.ok(withBugs.overall < 100 && withBugs.overall > 50);
    const sec = withBugs.categories.find((c) => c.category === 'SECURITY')!;
    assert.equal(sec.score, 75);
    assert.equal(sec.findingsCount, 1);
  });

  it('Bulguları önem derecesine göre (kritik → düşük) sıralar', () => {
    const sorted = sortFindingsByPriority([
      { category: 'SEO', severity: 'LOW' },
      { category: 'SECURITY', severity: 'CRITICAL' },
      { category: 'VISUAL', severity: 'MEDIUM' },
      { category: 'TECHNICAL', severity: 'HIGH' },
    ]);
    assert.deepEqual(
      sorted.map((s) => s.severity),
      ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
    );
  });

  it('Çözüm önerisine ilgili standart kaynak (MDN/WCAG/web.dev) bağlantısı ekler', () => {
    const enriched = enrichRecommendation({
      category: 'ACCESSIBILITY',
      severity: 'HIGH',
      title: 'Eksik etiket',
      description: 'Form alanında etiket yok.',
      recommendation: 'Form alanına label ekleyin.',
    });
    assert.ok(enriched.recommendation.includes('https://www.w3.org/TR/WCAG21/'));
  });

  it('Playwright ile geçerli bir A4 PDF raporu üretir', async () => {
    const outPath = join(tempDir, 'rapor.pdf');
    const quality = computeQualityScore([
      { category: 'BROKEN_LINK', severity: 'HIGH' },
      { category: 'MOBILE', severity: 'MEDIUM' },
    ]);

    await generateScanPdfReport(
      browser,
      {
        scanId: 'test-scan-1',
        url: 'https://ornek.com',
        createdAt: '15.12.2026 15:00',
        pagesScanned: 12,
        score: quality.overall,
        categoryScores: quality.categories,
        personaRuns: [
          { persona: 'novice', status: 'COMPLETED', steps: 8, findingsCount: 1 },
          { persona: 'keyboard', status: 'COMPLETED', steps: 10, findingsCount: 0 },
        ],
        findings: [
          {
            severity: 'HIGH',
            category: 'BROKEN_LINK',
            title: 'Kırık bağlantı (HTTP 404)',
            description: 'https://ornek.com/yok adresi 404 döndürdü.',
            recommendation: 'Bağlantıyı düzeltin.',
            pageUrl: 'https://ornek.com/',
          },
        ],
      },
      outPath,
    );

    const bytes = await readFile(outPath);
    assert.ok(bytes.length > 5_000, `PDF çok küçük: ${bytes.length}`);
    assert.equal(bytes.subarray(0, 5).toString('ascii'), '%PDF-', 'Geçerli PDF başlığı yok');
  });
});
