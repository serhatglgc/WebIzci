'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';

const WEIGHTS = [
  { key: 'H', weight: '0.35', label: 'Hata Yoğunluğu', desc: 'Önceki turlarda hata üreten alanlar daha fazla gizli hata barındırır.' },
  { key: 'P', weight: '0.20', label: 'Profil Çeşitliliği', desc: 'Birden fazla sanal kullanıcının ortaklaşa takıldığı alanlar öne alınır.' },
  { key: 'Ö', weight: '0.25', label: 'Önem Düzeyi', desc: 'Kritik ve yüksek önemdeki bulguların bulunduğu sayfalar önceliklidir.' },
  { key: 'K', weight: '0.20', label: 'Keşfedilmemişlik', desc: 'Az ziyaret edilen sayfalara keşif şansı tanıyarak kör noktaları önler.' },
];

const BENCHMARK_BARS = [
  { label: 'Sabit Senaryo', pct: 49.1, highlight: false },
  { label: 'Rastgele Gezgin', pct: 68.3, highlight: false },
  { label: 'Tek Profil (Ablasyon)', pct: 95.5, highlight: false },
  { label: 'Webİzci PB-ABD', pct: 100, highlight: true },
];

export function AdaptiveShowcase() {
  const [simulatedBug, setSimulatedBug] = useState(true);

  const pages = simulatedBug
    ? [
        { path: '/urunler', score: 0.86, persona: 'Dikkatsiz → Mobil Doğrulama', hot: true },
        { path: '/sepet', score: 0.58, persona: 'Sabırsız', hot: false },
        { path: '/iletisim', score: 0.34, persona: 'Klavye', hot: false },
      ]
    : [
        { path: '/sepet', score: 0.58, persona: 'Sabırsız', hot: false },
        { path: '/urunler', score: 0.42, persona: 'Acemi', hot: false },
        { path: '/iletisim', score: 0.34, persona: 'Klavye', hot: false },
      ];

  return (
    <section aria-labelledby="adaptif-baslik" className="relative py-14 sm:py-20">
      {/* Yumuşak radyal aksan ışığı */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-1/3 -z-10 h-64 w-80 rounded-full bg-accent/8 blur-3xl"
      />

      <div className="mb-8 max-w-2xl space-y-2">
        <span className="font-mono text-xs font-medium uppercase tracking-widest text-accent">
          Özgün Algoritma · PB-ABD
        </span>
        <h2
          id="adaptif-baslik"
          className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl"
        >
          Adaptif hata keşif motoru
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Sabit test senaryoları yerine, her tarama turunda bulgulardan öğrenen profil tabanlı
          önceliklendirme ve çapraz profil doğrulamasıyla yüksek yakalama oranı sağlar.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sol: Formül + 4 bileşen + Gerçek Benchmark Karşılaştırması */}
        <div className="min-w-0 space-y-4 lg:col-span-7">
          <div className="rounded-xl border border-border bg-[var(--surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Önceliklendirme Formülü
              </span>
              <code className="rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-xs font-semibold text-foreground">
                P(a) = 0.35·H + 0.20·P + 0.25·Ö + 0.20·K
              </code>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {WEIGHTS.map((w) => (
                <div
                  key={w.key}
                  className="rounded-lg border border-border/80 bg-[var(--background)] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">{w.label}</span>
                    <span className="font-mono text-xs font-semibold text-accent">
                      {w.key} · {w.weight}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{w.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 45 Koşuluk Benchmark Özeti */}
          <div className="rounded-xl border border-border bg-[var(--surface)] p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                Deneysel Hata Yakalama Oranı (45 Koşu · 3 Test Sitesi)
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">Recall (%)</span>
            </div>
            <div className="space-y-2.5">
              {BENCHMARK_BARS.map((b) => (
                <div key={b.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={b.highlight ? 'font-semibold text-foreground' : 'text-muted-foreground'}>
                      {b.label}
                    </span>
                    <span
                      className={`font-mono tabular-nums ${
                        b.highlight ? 'font-semibold text-emerald-400' : 'text-muted-foreground'
                      }`}
                    >
                      %{b.pct}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                    <div
                      className={`h-full rounded-full ${
                        b.highlight
                          ? 'bg-gradient-to-r from-primary to-emerald-400'
                          : 'bg-muted-foreground/45'
                      }`}
                      style={{ width: `${b.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sağ: İnteraktif Dinamik Öncelik Kuyruğu & Geri Besleme Döngüsü */}
        <div className="flex min-w-0 flex-col justify-between rounded-xl border border-border bg-[var(--surface)] p-5 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Canlı Öncelik Kuyruğu
              </span>
              <button
                type="button"
                onClick={() => setSimulatedBug((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-[var(--elevated)] px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary/60 cursor-pointer"
              >
                <RefreshCw className="size-3 text-accent" />
                {simulatedBug ? 'İlk durumu gör' : 'Yeni hata simüle et'}
              </button>
            </div>

            <div className="space-y-2.5">
              {pages.map((p, idx) => (
                <div
                  key={p.path}
                  className={`rounded-lg border p-3.5 transition-all duration-300 ${
                    p.hot
                      ? 'border-rose-500/45 bg-rose-500/8'
                      : 'border-border bg-[var(--background)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-muted-foreground">#{idx + 1}</span>
                      <span className="font-mono text-xs font-semibold text-foreground">{p.path}</span>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                        p.hot
                          ? 'bg-rose-500/20 text-rose-400'
                          : 'bg-[var(--elevated)] text-accent'
                      }`}
                    >
                      P = {p.score.toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Atanan profil: {p.persona}</span>
                    {p.hot && <span className="font-mono text-rose-400">Öncelik yükseldi</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-border/80 bg-[var(--background)] p-3.5 text-xs leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground">Yanlış alarm azaltma:</span> Kritik bir
            hata bulunduğunda aynı senaryo otomatik olarak ikinci bir kullanıcı profiliyle yeniden
            sınanır ve bulgu tekilleştirilir.
          </div>
        </div>
      </div>
    </section>
  );
}
