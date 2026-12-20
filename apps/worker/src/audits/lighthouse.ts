import { chromium } from 'playwright';
import type { AuditFinding } from './types';

export interface LighthouseMetrics {
  performance: number | null;
  seo: number | null;
  bestPractices: number | null;
  lcpMs: number | null;
  cls: number | null;
  fcpMs: number | null;
  tbtMs: number | null;
}

export interface LighthouseResult {
  metrics: LighthouseMetrics;
  findings: AuditFinding[];
}

// TypeScript commonjs derlemesinde ESM paketini dinamik import ile yükler
const dynamicImport = new Function('specifier', 'return import(specifier)') as <T>(
  specifier: string,
) => Promise<T>;

/**
 * Verilen URL üzerinde Lighthouse çalıştırır ve Core Web Vitals + kategori puanlarını
 * bulgulara dönüştürür. Playwright ile indirilen Chromium ikilisini kullanır.
 */
export async function auditLighthouse(url: string): Promise<LighthouseResult> {
  const [{ default: lighthouse }, chromeLauncher] = await Promise.all([
    dynamicImport<{ default: typeof import('lighthouse').default }>('lighthouse'),
    dynamicImport<typeof import('chrome-launcher')>('chrome-launcher'),
  ]);

  const chrome = await chromeLauncher.launch({
    chromePath: chromium.executablePath(),
    chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  });

  try {
    const runnerResult = await lighthouse(url, {
      port: chrome.port,
      output: 'json',
      logLevel: 'error',
      onlyCategories: ['performance', 'seo', 'best-practices'],
    });

    const lhr = runnerResult?.lhr;
    if (!lhr) {
      return {
        metrics: {
          performance: null,
          seo: null,
          bestPractices: null,
          lcpMs: null,
          cls: null,
          fcpMs: null,
          tbtMs: null,
        },
        findings: [],
      };
    }

    const toScore = (v: number | null | undefined) =>
      typeof v === 'number' ? Math.round(v * 100) : null;

    const metrics: LighthouseMetrics = {
      performance: toScore(lhr.categories.performance?.score),
      seo: toScore(lhr.categories.seo?.score),
      bestPractices: toScore(lhr.categories['best-practices']?.score),
      lcpMs: lhr.audits['largest-contentful-paint']?.numericValue ?? null,
      cls: lhr.audits['cumulative-layout-shift']?.numericValue ?? null,
      fcpMs: lhr.audits['first-contentful-paint']?.numericValue ?? null,
      tbtMs: lhr.audits['total-blocking-time']?.numericValue ?? null,
    };

    const findings: AuditFinding[] = [];

    if (metrics.performance !== null && metrics.performance < 75) {
      findings.push({
        category: 'PERFORMANCE',
        severity: metrics.performance < 50 ? 'HIGH' : 'MEDIUM',
        title: `Düşük Lighthouse performans puanı (${metrics.performance}/100)`,
        description: `Sayfanın Lighthouse performans puanı ${metrics.performance}/100 olarak ölçüldü.`,
        recommendation:
          'Görselleri sıkıştırın (WebP/AVIF), kullanılmayan JS/CSS kodunu azaltın ve sunucu yanıt süresini iyileştirin.',
        evidence: [{ type: 'NETWORK', data: { url, metrics } }],
      });
    }

    if (metrics.lcpMs !== null && metrics.lcpMs > 2500) {
      findings.push({
        category: 'PERFORMANCE',
        severity: metrics.lcpMs > 4000 ? 'HIGH' : 'MEDIUM',
        title: `Yavaş LCP (${Math.round(metrics.lcpMs)} ms)`,
        description: `Largest Contentful Paint ${Math.round(metrics.lcpMs)} ms sürdü (hedef ≤ 2500 ms).`,
        recommendation:
          'Ana görseli önceliklendirin (fetchpriority="high"), oluşturmayı engelleyen betikleri erteleyin ve önbellekleme kullanın.',
        evidence: [{ type: 'NETWORK', data: { url, lcpMs: Math.round(metrics.lcpMs) } }],
      });
    }

    if (metrics.cls !== null && metrics.cls > 0.1) {
      findings.push({
        category: 'PERFORMANCE',
        severity: metrics.cls > 0.25 ? 'HIGH' : 'MEDIUM',
        title: `Yüksek düzen kayması — CLS (${metrics.cls.toFixed(3)})`,
        description: `Cumulative Layout Shift değeri ${metrics.cls.toFixed(3)} olarak ölçüldü (hedef ≤ 0.1).`,
        recommendation:
          'Görsel ve reklam alanlarına sabit genişlik/yükseklik (width/height veya aspect-ratio) tanımlayın.',
        evidence: [{ type: 'DOM', data: { url, cls: Number(metrics.cls.toFixed(3)) } }],
      });
    }

    if (metrics.tbtMs !== null && metrics.tbtMs > 200) {
      findings.push({
        category: 'PERFORMANCE',
        severity: metrics.tbtMs > 600 ? 'HIGH' : 'LOW',
        title: `Yüksek ana iş parçacığı engelleme süresi — TBT (${Math.round(metrics.tbtMs)} ms)`,
        description: `Total Blocking Time ${Math.round(metrics.tbtMs)} ms olarak ölçüldü (hedef ≤ 200 ms).`,
        recommendation: 'Uzun süren JavaScript görevlerini bölün ve üçüncü parti betikleri erteleyin.',
        evidence: [{ type: 'NETWORK', data: { url, tbtMs: Math.round(metrics.tbtMs) } }],
      });
    }

    return { metrics, findings };
  } finally {
    await chrome.kill();
  }
}
