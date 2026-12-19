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
    const t = setInterval(check, 20_000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, []);

  const cfg: Record<HealthState, { dot: string; text: string; title: string }> = {
    checking: { dot: 'bg-slate-500', text: 'Kontrol', title: 'Sistem durumu kontrol ediliyor' },
    ok: { dot: 'bg-emerald-400', text: 'Çevrimiçi', title: 'API ve veritabanı hazır' },
    degraded: { dot: 'bg-amber-400', text: 'DB Bekliyor', title: 'Veritabanı bağlantısı bekleniyor' },
    offline: { dot: 'bg-rose-400', text: 'Çevrimdışı', title: 'API servisi kapalı' },
  };

  const c = cfg[state];
  return (
    <span
      title={c.title}
      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] font-medium text-muted-foreground"
    >
      <span className={`size-1.5 rounded-full ${c.dot} ${state === 'ok' ? 'animate-pulse-soft' : ''}`} />
      <span className="hidden sm:inline">{c.text}</span>
    </span>
  );
}
