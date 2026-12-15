'use client';

export function ScoreGauge({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const tone =
    clamped >= 85
      ? { stroke: '#10b981', text: 'text-emerald-600', grade: 'A', label: 'Mükemmel' }
      : clamped >= 70
        ? { stroke: '#3b82f6', text: 'text-blue-600', grade: 'B', label: 'İyi' }
        : clamped >= 55
          ? { stroke: '#f59e0b', text: 'text-amber-600', grade: 'C', label: 'Orta' }
          : { stroke: '#ef4444', text: 'text-rose-600', grade: 'D', label: 'İyileştirme Gerekli' };

  return (
    <div className="flex items-center gap-4">
      <div className="relative flex size-28 items-center justify-center">
        <svg className="size-full -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="9"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={tone.stroke}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-2xl font-extrabold tabular-nums ${tone.text}`}>{clamped}</span>
          <span className="text-[10px] font-medium text-muted-foreground">/ 100</span>
        </div>
      </div>

      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800">
          Not: {tone.grade}
        </div>
        <p className={`text-sm font-semibold ${tone.text}`}>{tone.label}</p>
        <p className="text-xs text-muted-foreground">9 kategori ağırlıklı puan</p>
      </div>
    </div>
  );
}
