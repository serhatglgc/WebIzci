import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { CategoryScore, FindingCategory, Severity } from '@webizci/shared';
import type { Browser } from 'playwright';

export interface PdfReportInput {
  scanId: string;
  url: string;
  createdAt: string;
  pagesScanned: number;
  score: number;
  categoryScores: CategoryScore[];
  personaRuns: { persona: string; status: string; steps: number; findingsCount: number }[];
  findings: {
    severity: Severity;
    category: FindingCategory;
    title: string;
    description: string;
    recommendation: string | null;
    pageUrl: string | null;
  }[];
}

const CAT_LABELS: Record<FindingCategory, string> = {
  BROKEN_LINK: 'Kırık Bağlantı',
  TECHNICAL: 'Teknik',
  SEO: 'SEO',
  PERFORMANCE: 'Performans',
  ACCESSIBILITY: 'Erişilebilirlik',
  VISUAL: 'Görsel',
  MOBILE: 'Mobil',
  UX: 'Kullanıcı Deneyimi',
  SECURITY: 'Güvenlik',
};

const SEV_COLORS: Record<Severity, string> = {
  CRITICAL: '#dc2626',
  HIGH: '#ea580c',
  MEDIUM: '#d97706',
  LOW: '#0284c7',
  INFO: '#64748b',
};

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildReportHtml(data: PdfReportInput): string {
  const scoreColor = data.score >= 80 ? '#16a34a' : data.score >= 55 ? '#d97706' : '#dc2626';

  const catRows = data.categoryScores
    .map(
      (c) => `
      <tr>
        <td>${esc(CAT_LABELS[c.category] ?? c.category)}</td>
        <td>
          <div class="bar-bg"><div class="bar-fill" style="width:${c.score}%;background:${c.score >= 80 ? '#16a34a' : c.score >= 55 ? '#d97706' : '#dc2626'}"></div></div>
        </td>
        <td class="num">${c.score}/100</td>
        <td class="num">${c.findingsCount}</td>
      </tr>`,
    )
    .join('');

  const personaRows = data.personaRuns
    .map(
      (p) => `
      <tr>
        <td>${esc(p.persona)}</td>
        <td>${esc(p.status)}</td>
        <td class="num">${p.steps}</td>
        <td class="num">${p.findingsCount}</td>
      </tr>`,
    )
    .join('');

  const findingItems = data.findings
    .slice(0, 80)
    .map(
      (f, idx) => `
      <div class="finding">
        <div class="finding-head">
          <span class="badge" style="background:${SEV_COLORS[f.severity]}">${f.severity}</span>
          <span class="cat">${esc(CAT_LABELS[f.category] ?? f.category)}</span>
          <strong>#${idx + 1} ${esc(f.title)}</strong>
        </div>
        <p class="desc">${esc(f.description)}</p>
        ${f.pageUrl ? `<p class="meta">Sayfa: ${esc(f.pageUrl)}</p>` : ''}
        ${f.recommendation ? `<p class="rec"><strong>Çözüm Önerisi:</strong> ${esc(f.recommendation)}</p>` : ''}
      </div>`,
    )
    .join('');

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <title>Webİzci Denetim Raporu</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1e293b; margin: 0; padding: 28px; font-size: 12px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 20px; }
    .brand { font-size: 20px; font-weight: 700; color: #1d4ed8; }
    .sub { color: #64748b; font-size: 11px; margin-top: 2px; }
    .score-box { text-align: center; border: 2px solid ${scoreColor}; border-radius: 10px; padding: 10px 18px; }
    .score-num { font-size: 28px; font-weight: 800; color: ${scoreColor}; line-height: 1; }
    .score-lbl { font-size: 10px; color: #64748b; text-transform: uppercase; margin-top: 4px; }
    h2 { font-size: 14px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin: 20px 0 10px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #f1f5f9; }
    th { font-size: 11px; color: #64748b; font-weight: 600; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .bar-bg { background: #e2e8f0; height: 8px; border-radius: 4px; overflow: hidden; width: 180px; }
    .bar-fill { height: 100%; border-radius: 4px; }
    .finding { border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; margin-bottom: 8px; page-break-inside: avoid; }
    .finding-head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 4px; }
    .badge { color: #fff; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; }
    .cat { background: #f1f5f9; color: #334155; font-size: 10px; padding: 2px 6px; border-radius: 4px; }
    .desc { margin: 4px 0; color: #334155; word-break: break-word; }
    .meta { margin: 2px 0; color: #64748b; font-size: 11px; word-break: break-all; }
    .rec { margin: 4px 0 0; color: #0f172a; background: #f8fafc; padding: 6px 8px; border-radius: 4px; word-break: break-word; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Webİzci — Web Kalite Denetim Raporu</div>
      <div class="sub">Hedef: ${esc(data.url)} · Tarih: ${esc(data.createdAt)} · Taranan sayfa: ${data.pagesScanned} · Toplam bulgu: ${data.findings.length}</div>
    </div>
    <div class="score-box">
      <div class="score-num">${data.score}</div>
      <div class="score-lbl">Kalite Puanı / 100</div>
    </div>
  </div>

  <h2>Kategori Puanları</h2>
  <table>
    <thead><tr><th>Kategori</th><th>Durum</th><th class="num">Puan</th><th class="num">Bulgu</th></tr></thead>
    <tbody>${catRows}</tbody>
  </table>

  ${
    data.personaRuns.length > 0
      ? `<h2>Sanal Kullanıcı Sonuçları</h2>
         <table>
           <thead><tr><th>Profil</th><th>Durum</th><th class="num">Adım</th><th class="num">Bulgu</th></tr></thead>
           <tbody>${personaRows}</tbody>
         </table>`
      : ''
  }

  <h2>Önceliklendirilmiş Bulgular ve Çözüm Önerileri</h2>
  ${findingItems || '<p>Bu taramada hata tespit edilmedi.</p>'}
</body>
</html>`;
}

/**
 * Playwright `page.pdf()` kullanarak denetim raporunu A4 PDF dosyasına dönüştürür.
 */
export async function generateScanPdfReport(
  browser: Browser,
  data: PdfReportInput,
  outPath: string,
): Promise<string> {
  await mkdir(dirname(outPath), { recursive: true });
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.setContent(buildReportHtml(data), { waitUntil: 'load' });
    await page.pdf({
      path: outPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '14mm', right: '12mm', bottom: '14mm', left: '12mm' },
    });
    return outPath;
  } finally {
    await context.close();
  }
}
