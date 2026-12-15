'use client';

import { useEffect, useState } from 'react';
import { API_URL } from '@/lib/api';

type HealthState = 'checking' | 'ok' | 'degraded' | 'offline';

export function ApiStatusPill() {
  const [state, setState] = useState<HealthState>('checking');

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const res = await fetch(`${API_URL}/health`, { cache: 'no-store' });
        if (!active) return;
        if (!res.ok) {
          setState('offline');
          return;
        }
        const data = (await res.json()) as { database?: string };
        setState(data.database === 'ok' ? 'ok' : 'degraded');
      } catch {
        if (active) setState('offline');
      }
    };
    check();
    const t = setInterval(check, 15_000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, []);

  const cfg: Record<HealthState, { dot: string; text: string; bg: string }> = {
    checking: { dot: 'bg-slate-400', text: 'Kontrol ediliyor…', bg: 'bg-slate-100 text-slate-600' },
    ok: { dot: 'bg-emerald-500', text: 'Motor Hazır', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    degraded: { dot: 'bg-amber-500', text: 'Veritabanı Bekleniyor', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
    offline: { dot: 'bg-rose-500', text: 'API Kapalı', bg: 'bg-rose-50 text-rose-700 border-rose-200' },
  };

  const c = cfg[state];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${c.bg}`}
    >
      <span className={`size-2 rounded-full ${c.dot} ${state === 'ok' ? 'animate-pulse' : ''}`} />
      {c.text}
    </span>
  );
}
