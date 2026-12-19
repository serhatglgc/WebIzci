'use client';

import { useEffect, useState } from 'react';

export function ScoreGauge({ score }: { score: number }) {
  const target = Math.max(0, Math.min(100, Math.round(score)));
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const duration = 550;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setDisplay(Math.round(target * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (display / 100) * circumference;

  const tone =
    target >= 85
      ? { stroke: '#34D399', text: 'text-emerald-400 light:text-emerald-600', grade: 'A', label: 'Mükemmel' }
      : target >= 70
        ? { stroke: '#38BDF8', text: 'text-sky-400 light:text-sky-600', grade: 'B', label: 'İyi' }
        : target >= 55
          ? { stroke: '#FBBF24', text: 'text-amber-400 light:text-amber-600', grade: 'C', label: 'Orta' }
          : { stroke: '#F87171', text: 'text-rose-400 light:text-rose-600', grade: 'D', label: 'İyileştirme Gerekli' };

  return (
    <div className="flex items-center gap-5">
      <div className="relative flex size-32 shrink-0 items-center justify-center">
        <svg className="size-full -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-border"
            strokeWidth="8"
          />
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke={tone.stroke}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-mono text-3xl font-semibold tabular-nums ${tone.text}`}>
            {display}
          </span>
          <span className="font-mono text-[10px] text-muted-foreground">/ 100</span>
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="inline-flex items-center rounded-md border border-border bg-[var(--elevated)] px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
          Not {tone.grade}
        </span>
        <p className={`text-sm font-semibold ${tone.text}`}>{tone.label}</p>
        <p className="text-xs text-muted-foreground">9 kategori ağırlıklı kalite skoru</p>
      </div>
    </div>
  );
}
