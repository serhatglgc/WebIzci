import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import {
  formatBenchmarkMarkdown,
  runMethodOnSite,
  summarizeBenchmark,
  type BenchmarkMethodId,
  type SingleRunMetrics,
} from '../src/benchmark/runner';
import { BENCHMARK_SITES } from '../src/benchmark/sites';

const REPEATS = Number(process.argv[2] ?? 3);
const METHODS: BenchmarkMethodId[] = [
  'static_fixed',
  'random_crawler',
  'ablation_single',
  'ablation_no_adapt',
  'pb_abd_proposed',
];

async function main() {
  console.log(`Webİzci Benchmark başlıyor (${BENCHMARK_SITES.length} site × ${METHODS.length} yöntem × ${REPEATS} tekrar)…`);
  const browser = await chromium.launch({ headless: true });
  const runs: SingleRunMetrics[] = [];

  try {
    for (const site of BENCHMARK_SITES) {
      const server = site.createHttpServer();
      await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
      const addr = server.address();
      if (!addr || typeof addr !== 'object') throw new Error('Sunucu portu alınamadı');
      const baseUrl = `http://127.0.0.1:${addr.port}`;

      try {
        for (const method of METHODS) {
          for (let i = 1; i <= REPEATS; i++) {
            const m = await runMethodOnSite(browser, site, baseUrl, method, i);
            runs.push(m);
            console.log(
              `  [${site.id}] ${method.padEnd(16)} #${i}: recall=%${m.recallPct} (${m.truePositives}/${m.totalGroundTruth}), fpr=%${m.falseAlarmPct}, ${m.durationMs}ms`,
            );
          }
        }
      } finally {
        await new Promise<void>((r) => server.close(() => r()));
      }
    }
  } finally {
    await browser.close();
  }

  const summaries = summarizeBenchmark(runs);
  const docsDir = resolve(__dirname, '../../../docs');
  await mkdir(docsDir, { recursive: true });

  const md = formatBenchmarkMarkdown(summaries, runs, REPEATS, BENCHMARK_SITES);
  await writeFile(resolve(docsDir, 'BENCHMARK_RESULTS.md'), md, 'utf-8');
  await writeFile(
    resolve(docsDir, 'benchmark-results.json'),
    JSON.stringify({ generatedAt: new Date().toISOString(), repeats: REPEATS, summaries, runs }, null, 2),
    'utf-8',
  );

  console.log('\n=== ÖZET ===');
  for (const s of summaries) {
    console.log(
      `${s.label.padEnd(44)} | Recall: %${s.recallMean} ± ${s.recallStd} | FPR: %${s.falseAlarmMean} | Süre: ${s.durationMeanMs} ms`,
    );
  }
  console.log('\nRapor kaydedildi: docs/BENCHMARK_RESULTS.md');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
