'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Clock, ServerOff, Sparkles } from 'lucide-react';
import type { ScanSummary } from '@webizci/shared';
import { StatusBadge } from '@/components/badges';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';

export function RecentScans() {
  const [scans, setScans] = useState<ScanSummary[] | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    api
      .listScans()
      .then((data) => {
        setScans(data);
        setOffline(false);
      })
      .catch(() => setOffline(true));
  }, []);

  if (offline) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center space-y-3">
        <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <ServerOff className="size-5" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-900">Arka uç servisi şu an çalışmıyor</p>
          <p className="mx-auto max-w-md text-xs text-muted-foreground">
            Canlı tarama başlatmak için Docker servislerini (PostgreSQL + Redis) açıp{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] border">
              npm run dev
            </code>{' '}
            çalıştırın. Dilerseniz tam özellikli örnek raporu hemen inceleyebilirsiniz.
          </p>
        </div>
        <Button asChild size="sm" variant="default" className="rounded-lg">
          <Link href="/scans/demo">
            <Sparkles className="size-3.5" /> Canlı Örnek Raporu İncele
          </Link>
        </Button>
      </div>
    );
  }

  if (!scans) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
        ))}
      </div>
    );
  }

  if (scans.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-6 text-center space-y-2">
        <p className="text-sm font-medium text-slate-700">Henüz kayıtlı tarama yok</p>
        <p className="text-xs text-muted-foreground">
          Yukarıdaki alana bir URL girerek ilk otonom denetiminizi başlatın veya örnek raporu inceleyin.
        </p>
        <Button asChild size="sm" variant="outline" className="mt-2">
          <Link href="/scans/demo">
            <Sparkles className="size-3.5" /> Örnek Raporu Gör
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border/70">
      {scans.map((s) => (
        <li key={s.id}>
          <Link
            href={`/scans/${s.id}`}
            className="group flex items-center justify-between gap-4 rounded-lg px-2 py-3 transition-colors hover:bg-slate-50"
          >
            <div className="min-w-0 space-y-0.5">
              <p className="flex items-center gap-1.5 truncate font-medium text-slate-900 group-hover:text-indigo-700">
                <span className="truncate">{s.url}</span>
                <ArrowUpRight className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
              </p>
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="size-3" />
                {new Date(s.createdAt).toLocaleString('tr-TR')} · {s.pagesScanned} sayfa
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              {s.score !== null && (
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                    s.score >= 80
                      ? 'bg-emerald-50 text-emerald-700'
                      : s.score >= 55
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {s.score}/100
                </span>
              )}
              <StatusBadge status={s.status} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
