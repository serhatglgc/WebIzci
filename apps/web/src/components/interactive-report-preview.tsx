'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { FindingCategory } from '@webizci/shared';
import { SeverityBadge } from '@/components/badges';
import { ScoreGauge } from '@/components/score-gauge';
import { Badge } from '@/components/ui/badge';
import { DEMO_SCAN } from '@/lib/demo-scan';

const CAT_LABELS: Record<FindingCategory, string> = {
  BROKEN_LINK: 'Kırık Bağlantı',
  TECHNICAL: 'Teknik',
  SEO: 'SEO',
  PERFORMANCE: 'Performans',
  ACCESSIBILITY: 'Erişilebilirlik',
  VISUAL: 'Görsel',
  MOBILE: 'Mobil',
  UX: 'UX',
  SECURITY: 'Güvenlik',
};

export function InteractiveReportPreview() {
  const findings = DEMO_SCAN.findings.slice(0, 5);
  const [selectedId, setSelectedId] = useState(findings[0].id);
  const selected = findings.find((f) => f.id === selectedId) ?? findings[0];

  return (
    <section aria-labelledby="ornek-rapor-baslik" className="relative py-14 sm:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/4 top-1/2 -z-10 h-72 w-96 -translate-y-1/2 rounded-full bg-primary/8 blur-3xl"
      />

      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl space-y-2">
          <span className="font-mono text-xs font-medium uppercase tracking-widest text-accent">
            İnteraktif Örnek Rapor
          </span>
          <h2
            id="ornek-rapor-baslik"
            className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl"
          >
            Karar vermeyi hızlandıran kanıtlı raporlar
          </h2>
          <p className="text-sm text-muted-foreground sm:text-base">
            Ana sayfadan ayrılmadan bir bulguya tıklayın; teknik kanıtını ve önerilen çözümü anında
            inceleyin.
          </p>
        </div>

        <Link
          href="/scans/demo"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/60 hover:text-accent"
        >
          Tam raporu aç <ArrowUpRight className="size-3.5" />
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-[var(--surface)] shadow-xl shadow-black/25">
        {/* Üst Özet: Kalite Puanı + Kategori Performans Grafiği */}
        <div className="grid gap-6 border-b border-border p-5 lg:grid-cols-12">
          <div className="flex items-center lg:col-span-4">
            <ScoreGauge score={DEMO_SCAN.score ?? 87} />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-8">
            {DEMO_SCAN.categoryScores.slice(0, 6).map((c) => {
              const barColor =
                c.score >= 80 ? 'bg-emerald-400' : c.score >= 55 ? 'bg-amber-400' : 'bg-rose-400';
              return (
                <div
                  key={c.category}
                  className="space-y-1.5 rounded-lg border border-border/80 bg-[var(--background)] p-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{CAT_LABELS[c.category]}</span>
                    <span className="font-mono text-muted-foreground tabular-nums">{c.score}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${c.score}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Alt Bölüm: Sol Bulgu Listesi + Sağ Kanıt & Çözüm Önerisi */}
        <div className="grid lg:grid-cols-12">
          <div className="min-w-0 divide-y divide-border/70 border-b border-border lg:col-span-5 lg:border-b-0 lg:border-r">
            {findings.map((f) => {
              const isSelected = f.id === selected.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedId(f.id)}
                  className={`flex w-full flex-col gap-1.5 p-4 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--elevated)]'
                      : 'hover:bg-[var(--elevated)]/50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <SeverityBadge severity={f.severity} />
                    <Badge variant="outline">{CAT_LABELS[f.category]}</Badge>
                  </div>
                  <span className="text-sm font-medium text-foreground">{f.title}</span>
                  {f.pageUrl && (
                    <span className="truncate font-mono text-[11px] text-muted-foreground">
                      {f.pageUrl}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="min-w-0 space-y-4 bg-[var(--background)]/60 p-5 lg:col-span-7">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <SeverityBadge severity={selected.severity} />
                <Badge variant="outline">{CAT_LABELS[selected.category]}</Badge>
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Örnek bulgu
                </span>
              </div>
              <h3 className="text-base font-semibold text-foreground">{selected.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{selected.description}</p>
            </div>

            {selected.recommendation && (
              <div className="rounded-lg border border-primary/30 bg-primary/8 p-3.5">
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-primary">
                  Çözüm Önerisi
                </span>
                <p className="mt-1 text-xs leading-relaxed text-foreground">
                  {selected.recommendation}
                </p>
              </div>
            )}

            {selected.evidence[0]?.data && (
              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Hata Kanıtı ({selected.evidence[0].type})
                </span>
                <pre className="overflow-auto rounded-lg border border-border bg-[var(--surface)] p-3 font-mono text-xs text-foreground/90">
                  {JSON.stringify(selected.evidence[0].data, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
