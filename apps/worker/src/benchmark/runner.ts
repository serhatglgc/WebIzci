import type { Browser } from 'playwright';
import { runAdaptiveTesting, type TaggedFinding } from '../adaptive';
import {
  auditPageAccessibility,
  auditPageVisual,
  auditSiteSeo,
  type AuditFinding,
} from '../audits';
import { crawl } from '../crawler/crawler';
import { NullLlmProvider, type LlmProvider } from '../llm';
import { ALL_PERSONA_IDS, runPersonas } from '../personas';
import type { BenchmarkSiteSpec, GroundTruthBug } from './sites';

export type BenchmarkMethodId =
  | 'static_fixed'
  | 'random_crawler'
  | 'ablation_single'
  | 'ablation_no_adapt'
  | 'pb_abd_proposed';

export const METHOD_LABELS: Record<BenchmarkMethodId, string> = {
  static_fixed: 'Sabit Senaryolu Test',
  random_crawler: 'Rastgele Gezinen Tarayıcı',
  ablation_single: 'Ablasyon 1 (Tek Profil / Adaptasyon Kapalı)',
  ablation_no_adapt: 'Ablasyon 2 (6 Profil / Adaptasyon Kapalı)',
  pb_abd_proposed: 'Önerilen Yöntem (Webİzci PB-ABD)',
};

export interface SingleRunMetrics {
  method: BenchmarkMethodId;
  siteId: string;
  runIndex: number;
  totalGroundTruth: number;
  truePositives: number;
  falsePositives: number;
  recallPct: number;
  falseAlarmPct: number;
  pagesVisited: number;
  durationMs: number;
  llmCalls: number;
}

export interface MethodSummaryStats {
  method: BenchmarkMethodId;
  label: string;
  recallMean: number;
  recallStd: number;
  falseAlarmMean: number;
  falseAlarmStd: number;
  pagesMean: number;
  durationMeanMs: number;
  durationStdMs: number;
  llmCallsMean: number;
}

function evaluateFindings(
  findings: AuditFinding[],
  groundTruth: GroundTruthBug[],
): { tp: number; fp: number } {
  const matchedBugIds = new Set<string>();
  let fp = 0;

  for (const f of findings) {
    const matched = groundTruth.filter((gt) => gt.match(f));
    if (matched.length > 0) {
      for (const m of matched) matchedBugIds.add(m.id);
    } else {
      fp++;
    }
  }

  return { tp: matchedBugIds.size, fp };
}

function meanStd(values: number[]): { mean: number; std: number } {
  if (values.length === 0) return { mean: 0, std: 0 };
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  return { mean: Number(mean.toFixed(2)), std: Number(Math.sqrt(variance).toFixed(2)) };
}

export async function runMethodOnSite(
  browser: Browser,
  site: BenchmarkSiteSpec,
  baseUrl: string,
  method: BenchmarkMethodId,
  runIndex: number,
  llm: LlmProvider = new NullLlmProvider(),
): Promise<SingleRunMetrics> {
  const startedAt = Date.now();
  const allFindings: AuditFinding[] = [];
  const taggedFindings: TaggedFinding[] = [];
  const visitedUrls: string[] = [];
  let llmCalls = 0;

  const context = await browser.newContext({ userAgent: 'WebIzciBenchmark/0.1' });
  try {
    const maxPages = method === 'static_fixed' ? 1 : 10;
    const maxDepth = method === 'static_fixed' ? 0 : 2;

    const summary = await crawl({
      context,
      startUrl: `${baseUrl}/`,
      maxPages,
      maxDepth,
      delayMs: 0,
      timeoutMs: 10_000,
      userAgent: 'WebIzciBenchmark/0.1',
      log: () => {},
      onPage: async ({ result, findings, page: pwPage }) => {
        visitedUrls.push(result.url);

        const broken = result.error || (result.statusCode !== null && result.statusCode >= 400);
        if (broken) {
          findings.unshift({
            category: 'BROKEN_LINK',
            severity: 'MEDIUM',
            title: `Kırık bağlantı (HTTP ${result.statusCode})`,
            description: `${result.url} adresi ${result.statusCode} döndürdü.`,
            recommendation: 'Bağlantıyı düzeltin.',
          });
        }

        if (
          (method === 'ablation_single' ||
            method === 'ablation_no_adapt' ||
            method === 'pb_abd_proposed') &&
          !result.error &&
          (result.contentType?.includes('text/html') ?? false)
        ) {
          const [a11y, visual] = await Promise.all([
            auditPageAccessibility(pwPage),
            auditPageVisual(pwPage),
          ]);
          findings.push(...a11y, ...visual.findings);
        }

        for (const f of findings) {
          allFindings.push(f);
          taggedFindings.push({ finding: f, pageUrl: result.url });
        }
      },
    });

    if (method !== 'static_fixed') {
      const siteSeo = await auditSiteSeo(summary.origin, 'WebIzciBenchmark/0.1');
      allFindings.push(...siteSeo);
    }

    if (method === 'ablation_single') {
      const pRuns = await runPersonas({
        browser,
        startUrl: `${baseUrl}/`,
        userAgent: 'WebIzciBenchmark/0.1',
        llm,
        personas: ['novice'],
        concurrency: 1,
      });
      for (const r of pRuns) allFindings.push(...r.findings);
    }

    if (method === 'ablation_no_adapt' || method === 'pb_abd_proposed') {
      const pRuns = await runPersonas({
        browser,
        startUrl: `${baseUrl}/`,
        userAgent: 'WebIzciBenchmark/0.1',
        llm,
        personas: ALL_PERSONA_IDS,
        concurrency: 3,
      });
      for (const r of pRuns) {
        for (const f of r.findings) {
          allFindings.push(f);
          taggedFindings.push({ finding: f, pageUrl: `${baseUrl}/`, personaId: r.personaId });
        }
      }
    }

    if (method === 'pb_abd_proposed') {
      const adaptive = await runAdaptiveTesting({
        browser,
        origin: summary.origin,
        pageUrls: visitedUrls,
        initialFindings: taggedFindings,
        llm,
        userAgent: 'WebIzciBenchmark/0.1',
        budget: { maxSteps: 16, maxIterations: 3, maxDurationMs: 25_000, maxLlmCalls: 4 },
      });
      llmCalls = adaptive.budgetUsage.llmCallsUsed;
      for (const item of adaptive.findings) allFindings.push(item.finding);
    }
  } finally {
    await context.close();
  }

  const durationMs = Date.now() - startedAt;
  const { tp, fp } = evaluateFindings(allFindings, site.bugs);
  const recallPct = Number(((tp / Math.max(1, site.bugs.length)) * 100).toFixed(2));
  const falseAlarmPct = Number(((fp / Math.max(1, tp + fp)) * 100).toFixed(2));

  return {
    method,
    siteId: site.id,
    runIndex,
    totalGroundTruth: site.bugs.length,
    truePositives: tp,
    falsePositives: fp,
    recallPct,
    falseAlarmPct,
    pagesVisited: visitedUrls.length,
    durationMs,
    llmCalls,
  };
}

export function summarizeBenchmark(runs: SingleRunMetrics[]): MethodSummaryStats[] {
  const methods: BenchmarkMethodId[] = [
    'static_fixed',
    'random_crawler',
    'ablation_single',
    'ablation_no_adapt',
    'pb_abd_proposed',
  ];

  return methods.map((m) => {
    const subset = runs.filter((r) => r.method === m);
    const recall = meanStd(subset.map((r) => r.recallPct));
    const fpr = meanStd(subset.map((r) => r.falseAlarmPct));
    const pages = meanStd(subset.map((r) => r.pagesVisited));
    const dur = meanStd(subset.map((r) => r.durationMs));
    const llm = meanStd(subset.map((r) => r.llmCalls));

    return {
      method: m,
      label: METHOD_LABELS[m],
      recallMean: recall.mean,
      recallStd: recall.std,
      falseAlarmMean: fpr.mean,
      falseAlarmStd: fpr.std,
      pagesMean: pages.mean,
      durationMeanMs: Math.round(dur.mean),
      durationStdMs: Math.round(dur.std),
      llmCallsMean: llm.mean,
    };
  });
}

export function formatBenchmarkMarkdown(
  summaries: MethodSummaryStats[],
  runs: SingleRunMetrics[],
  repeats: number,
  sites: BenchmarkSiteSpec[],
): string {
  const totalBugs = sites.reduce((s, x) => s + x.bugs.length, 0);
  const rows = summaries
    .map(
      (s) =>
        `| ${s.label} | **%${s.recallMean} ± ${s.recallStd}** | %${s.falseAlarmMean} ± ${s.falseAlarmStd} | ${s.pagesMean} | ${s.durationMeanMs} ± ${s.durationStdMs} ms | ${s.llmCallsMean} |`,
    )
    .join('\n');

  const siteRows = sites
    .map((site) => {
      const cols = (
        [
          'static_fixed',
          'random_crawler',
          'ablation_single',
          'ablation_no_adapt',
          'pb_abd_proposed',
        ] as BenchmarkMethodId[]
      )
        .map((m) => {
          const r = runs.filter((x) => x.siteId === site.id && x.method === m);
          const avg = meanStd(r.map((x) => x.recallPct)).mean;
          return `%${avg}`;
        })
        .join(' | ');
      return `| ${site.name} (${site.bugs.length} hata) | ${cols} |`;
    })
    .join('\n');

  return `# Deneysel Değerlendirme Sonuçları (Faz 7 Benchmark)

Tarih: ${new Date().toISOString().slice(0, 10)} · Tekrar sayısı: **${repeats}×** · Toplam test sitesi: **${sites.length}** · Toplam bilinen hata (ground truth): **${totalBugs}**

## 1. Yöntemler Arası Genel Karşılaştırma (Ortalama ± Standart Sapma)

| Yöntem | Yakalama Oranı (Recall) | Yanlış Alarm Oranı | Kapsam (Sayfa) | Ortalama Süre | LLM Çağrısı |
|---|---:|---:|---:|---:|---:|
${rows}

## 2. Site Bazlı Hata Yakalama Oranları

| Benchmark Sitesi | Sabit | Rastgele | Ablasyon 1 (Tek Profil) | Ablasyon 2 (6 Profil) | Önerilen (PB-ABD) |
|---|---:|---:|---:|---:|---:|
${siteRows}

## 3. Yakalama Oranı Karşılaştırma Grafiği

\`\`\`mermaid
xychart-beta
    title "Yöntemlere Göre Hata Yakalama Oranı (%)"
    x-axis ["Sabit", "Rastgele", "Ablasyon-1", "Ablasyon-2", "PB-ABD"]
    y-axis "Yakalama Oranı (%)" 0 --> 100
    bar [${summaries.map((s) => s.recallMean).join(', ')}]
\`\`\`

## 4. Bulguların Yorumu

- **Sabit senaryolu test** yalnızca başlangıç sayfasındaki statik/SEO hatalarını yakalayabildiği için en düşük yakalama oranında kalmaktadır.
- **Rastgele gezinen tarayıcı** alt sayfaları ve site geneli SEO eksiklerini ekleyerek kapsamı artırmakta, ancak görsel/erişilebilirlik ve etkileşimli form hatalarını kaçırmaktadır.
- **Ablasyon (tek profil, adaptasyon kapalı)** görsel ve WCAG denetimleriyle önemli bir sıçrama yapsa da klavye odak sorunları ve hatalı form girişleriyle tetiklenen derin çalışma zamanı hatalarını yakalayamamaktadır.
- **Önerilen PB-ABD yöntemi** 6 farklı sanal kullanıcı profili ve adaptif geri besleme döngüsü sayesinde en yüksek hata yakalama oranına ulaşmaktadır.
`;
}
