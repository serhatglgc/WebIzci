'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';

const NOTIFICATIONS = [
  { id: 'links', status: 'ok' as const, text: '24 bağlantı kontrol edildi', tag: 'HTTP' },
  { id: 'contrast', status: 'warn' as const, text: 'Düşük renk kontrastı', tag: 'WCAG' },
  { id: 'broken', status: 'err' as const, text: 'Kırık bağlantı tespit edildi', tag: '404' },
  { id: 'mobile', status: 'ok' as const, text: 'Mobil uyumluluk kontrol edildi', tag: '390px' },
];

const ACTIVE_PHASES = [
  { label: 'DOM & bağlantı taraması', score: 94, activeBox: 'nav' },
  { label: 'Kontrast & WCAG denetimi', score: 91, activeBox: 'hero' },
  { label: 'Kırık kaynak tespiti', score: 86, activeBox: 'card' },
  { label: 'Mobil kırılım & düzen testi', score: 88, activeBox: 'cta' },
];

export function HeroScanVisual() {
  const [phaseIdx, setPhaseIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setPhaseIdx((i) => (i + 1) % ACTIVE_PHASES.length);
    }, 2600);
    return () => clearInterval(id);
  }, []);

  const phase = ACTIVE_PHASES[phaseIdx];
  const scoreRingOffset = 100.5 - (phase.score / 100) * 100.5;

  return (
    <div
      aria-label="Örnek web denetim simülasyonu"
      className="relative mx-auto w-full max-w-[560px] select-none"
    >
      {/* Kontrollü arka plan ışık halesi */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-tr from-primary/15 via-accent/10 to-transparent blur-2xl"
      />

      {/* Üst etiket çubuğu: Açıkça "Örnek denetim" etiketi */}
      <div className="relative z-10 mb-2.5 flex items-center justify-between px-1">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <span className="size-1.5 rounded-full bg-accent animate-pulse-soft" />
          Örnek denetim
        </span>
        <span className="font-mono text-[11px] text-muted-foreground">{phase.label}</span>
      </div>

      {/* Perspektifli Modern Tarayıcı Penceresi */}
      <div className="relative z-10 transition-transform duration-500 ease-out lg:[transform:perspective(1200px)_rotateY(-5deg)_rotateX(2deg)] lg:hover:[transform:perspective(1200px)_rotateY(-1deg)_rotateX(0.5deg)]">
        <div className="relative overflow-hidden rounded-xl border border-border bg-[var(--surface)] shadow-2xl shadow-black/40">
          {/* Tarayıcı üst çubuğu */}
          <div className="flex items-center justify-between gap-2 border-b border-border bg-[var(--elevated)] px-3.5 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-border" />
              <span className="size-2.5 rounded-full bg-border" />
              <span className="size-2.5 rounded-full bg-border" />
            </div>
            <div className="flex flex-1 items-center justify-center">
              <div className="flex items-center gap-2 rounded-md border border-border/80 bg-[var(--background)] px-3 py-1 font-mono text-[11px] text-muted-foreground">
                <span className="size-1.5 rounded-full bg-emerald-400" />
                <span>https://ornek-magaza.com</span>
              </div>
            </div>
            {/* Animasyonlu kalite puanı göstergesi */}
            <div className="flex items-center gap-1.5 rounded-md border border-border bg-[var(--background)] px-2 py-0.5">
              <svg className="size-4 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                <circle
                  cx="18"
                  cy="18"
                  r="16"
                  fill="none"
                  stroke="currentColor"
                  className="text-border"
                  strokeWidth="3.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="16"
                  fill="none"
                  stroke="#34D399"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray="100.5"
                  strokeDashoffset={scoreRingOffset}
                  className="transition-all duration-700"
                />
              </svg>
              <span className="font-mono text-[11px] font-semibold tabular-nums text-foreground">
                {phase.score}
              </span>
            </div>
          </div>

          {/* İç Web Sitesi Arayüzü + Mavi Tarama Işığı */}
          <div className="relative overflow-hidden bg-[var(--background)] p-4">
            {/* Süpüren elektrik mavisi tarama ışığı */}
            <div
              aria-hidden="true"
              className="animate-scan-beam pointer-events-none absolute inset-x-0 top-0 z-20"
            >
              <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-accent to-transparent shadow-[0_0_16px_2px_rgba(56,189,248,0.65)]" />
              <div className="h-14 w-full bg-gradient-to-b from-accent/15 to-transparent" />
            </div>

            {/* Örnek site üst menü */}
            <div
              className={`mb-4 flex items-center justify-between rounded-lg border px-3 py-2 transition-colors duration-300 ${
                phase.activeBox === 'nav'
                  ? 'border-accent/70 bg-accent/5'
                  : 'border-border/70 bg-[var(--surface)]/70'
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="size-4 rounded bg-primary/40" />
                <div className="h-2 w-16 rounded bg-foreground/25" />
              </div>
              <div className="flex items-center gap-2.5">
                <div className="h-1.5 w-10 rounded bg-muted-foreground/30" />
                <div className="h-1.5 w-10 rounded bg-muted-foreground/30" />
                <div className="h-5 w-14 rounded bg-primary/25 border border-primary/40" />
              </div>
              {phase.activeBox === 'nav' && (
                <span className="absolute right-6 top-2.5 rounded bg-accent px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-950">
                  &lt;nav&gt; OK
                </span>
              )}
            </div>

            {/* Örnek site hero alanı + kontrast uyarısı */}
            <div className="mb-4 grid grid-cols-[1.35fr_1fr] gap-3">
              <div
                className={`relative rounded-lg border p-3 transition-colors duration-300 ${
                  phase.activeBox === 'hero'
                    ? 'border-amber-400/80 bg-amber-400/5'
                    : 'border-border/60 bg-[var(--surface)]/60'
                }`}
              >
                <div className="mb-2 h-2.5 w-3/4 rounded bg-foreground/30" />
                <div className="mb-1.5 h-2 w-full rounded bg-muted-foreground/20" />
                <div className="mb-3 h-2 w-2/3 rounded bg-muted-foreground/15" />
                <div
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 transition-all duration-300 ${
                    phase.activeBox === 'cta'
                      ? 'border border-accent bg-accent/20'
                      : 'bg-primary/30'
                  }`}
                >
                  <span className="h-1.5 w-12 rounded bg-foreground/70" />
                </div>
                <span className="absolute -top-2 right-2 rounded border border-amber-400/50 bg-[var(--elevated)] px-1.5 py-0.5 font-mono text-[9px] text-amber-400">
                  Kontrast 2.8:1
                </span>
              </div>

              <div className="flex flex-col justify-between rounded-lg border border-border/60 bg-[var(--surface)]/60 p-3">
                <div className="h-14 rounded-md border border-border/50 bg-gradient-to-br from-primary/15 to-accent/10" />
                <div className="mt-2 flex items-center justify-between">
                  <span className="h-1.5 w-14 rounded bg-muted-foreground/25" />
                  <span className="font-mono text-[9px] text-emerald-400">alt=&quot;ok&quot;</span>
                </div>
              </div>
            </div>

            {/* Örnek ürün kartları — 2. kartta kırmızı hata çerçevesi */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-lg border border-border/60 bg-[var(--surface)]/60 p-2.5">
                <div className="mb-2 h-9 rounded bg-muted/80" />
                <div className="h-1.5 w-3/4 rounded bg-muted-foreground/30" />
                <div className="mt-1.5 font-mono text-[9px] text-emerald-400">200 OK</div>
              </div>

              {/* Kırık bağlantı kırmızı çerçeve ile işaretli */}
              <div className="relative rounded-lg border border-dashed border-rose-400/90 bg-rose-500/8 p-2.5 shadow-[0_0_0_1px_rgba(248,113,113,0.18)]">
                <span className="absolute -top-2 left-2 rounded bg-rose-500 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-white">
                  404 Kırık
                </span>
                <div className="mb-2 h-9 rounded border border-rose-400/30 bg-rose-500/10" />
                <div className="h-1.5 w-3/4 rounded bg-rose-300/40" />
                <div className="mt-1.5 font-mono text-[9px] text-rose-400">/kampanya</div>
              </div>

              <div className="rounded-lg border border-border/60 bg-[var(--surface)]/60 p-2.5">
                <div className="mb-2 h-9 rounded bg-muted/80" />
                <div className="h-1.5 w-2/3 rounded bg-muted-foreground/30" />
                <div className="mt-1.5 font-mono text-[9px] text-emerald-400">200 OK</div>
              </div>
            </div>

            {/* Sayfalar arası bağlantı noktaları (SVG) */}
            <div className="mt-3.5 flex items-center justify-between rounded-lg border border-border/60 bg-[var(--surface)]/70 px-3 py-1.5">
              <svg viewBox="0 0 260 22" className="h-5 w-full" aria-hidden="true">
                <line x1="18" y1="11" x2="92" y2="11" stroke="#6366F1" strokeOpacity="0.5" strokeWidth="1.2" />
                <line x1="92" y1="11" x2="168" y2="11" stroke="#38BDF8" strokeOpacity="0.5" strokeWidth="1.2" />
                <line
                  x1="168"
                  y1="11"
                  x2="242"
                  y2="11"
                  stroke="#F87171"
                  strokeOpacity="0.6"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
                <circle cx="18" cy="11" r="3.5" fill="#34D399" />
                <circle cx="92" cy="11" r="3.5" fill="#6366F1" />
                <circle cx="168" cy="11" r="3.5" fill="#38BDF8" />
                <circle cx="242" cy="11" r="3.5" fill="#F87171" />
                {/* Hareket eden tarama sinyali */}
                <circle r="2.2" fill="#38BDF8">
                  <animateMotion dur="3.4s" repeatCount="indefinite" path="M18,11 L168,11" />
                </circle>
              </svg>
              <span className="ml-2 shrink-0 font-mono text-[10px] text-muted-foreground">
                4 düğüm
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Analiz Bildirimleri Grid'i */}
      <div className="relative z-10 mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {NOTIFICATIONS.map((n, idx) => {
          const highlighted = idx === phaseIdx;
          const Icon = n.status === 'ok' ? Check : n.status === 'warn' ? AlertTriangle : X;
          const iconTone =
            n.status === 'ok'
              ? 'text-emerald-400 bg-emerald-500/12 border-emerald-500/30'
              : n.status === 'warn'
                ? 'text-amber-400 bg-amber-500/12 border-amber-500/30'
                : 'text-rose-400 bg-rose-500/12 border-rose-500/30';

          return (
            <div
              key={n.id}
              className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-all duration-300 ${
                highlighted
                  ? 'border-primary/50 bg-[var(--elevated)] shadow-md shadow-black/20'
                  : 'border-border/80 bg-[var(--surface)]/90'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`flex size-4 shrink-0 items-center justify-center rounded border ${iconTone}`}
                >
                  <Icon className="size-2.5" />
                </span>
                <span className="truncate font-medium text-foreground">{n.text}</span>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{n.tag}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
