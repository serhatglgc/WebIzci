'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Clock, Search, ServerOff } from 'lucide-react';
import type { ScanStatus, ScanSummary } from '@webizci/shared';
import { StatusBadge } from '@/components/badges';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';

export default function HistoryPage() {
  const [scans, setScans] = useState<ScanSummary[] | null>(null);
  const [offline, setOffline] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ScanStatus | 'ALL'>('ALL');

  useEffect(() => {
    api
      .listScans()
      .then((data) => {
        setScans(data);
        setOffline(false);
      })
      .catch(() => setOffline(true));
  }, []);

  const filtered = useMemo(() => {
    if (!scans) return [];
    const q = query.trim().toLowerCase();
    return scans.filter((s) => {
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (q && !s.url.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [scans, query, statusFilter]);

  return (
    <div className="space-y-8 py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <span className="font-mono text-xs uppercase tracking-widest text-accent">Arşiv</span>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Denetim Geçmişi
          </h1>
          <p className="text-sm text-muted-foreground">
            Daha önce yürütülen taramaların kalite puanları, durumları ve rapor bağlantıları.
          </p>
        </div>

        <Button asChild size="sm">
          <Link href="/">Yeni Denetim Başlat</Link>
        </Button>
      </div>

      {/* Filtre Çubuğu */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="URL ile ara…"
            className="pl-9"
            aria-label="URL ara"
          />
        </div>
        <select
          aria-label="Durum filtresi"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ScanStatus | 'ALL')}
          className="h-10 rounded-lg border border-border bg-[var(--surface)] px-3 text-sm text-foreground outline-none focus-visible:border-primary"
        >
          <option value="ALL">Tüm durumlar</option>
          <option value="COMPLETED">Tamamlandı</option>
          <option value="RUNNING">Denetleniyor</option>
          <option value="QUEUED">Sırada</option>
          <option value="CANCELLED">İptal Edildi</option>
          <option value="FAILED">Başarısız</option>
        </select>
      </div>

      {/* Liste */}
      <div className="overflow-hidden rounded-xl border border-border bg-[var(--surface)]">
        {offline ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <ServerOff className="size-6 text-amber-400" />
            <p className="text-sm font-medium text-foreground">API servisine bağlanılamadı</p>
            <p className="max-w-md text-xs text-muted-foreground">
              Geçmiş taramaları görüntülemek için API ve PostgreSQL servisinin açık olması gerekir.
            </p>
            <Button asChild size="sm" variant="outline">
              <Link href="/scans/demo">Örnek Raporu İncele</Link>
            </Button>
          </div>
        ) : !scans ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-lg bg-[var(--elevated)]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center text-sm text-muted-foreground">
            Kriterlere uyan denetim kaydı bulunamadı.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-[var(--elevated)]/60 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-medium">Hedef URL</th>
                  <th className="px-4 py-3 font-medium">Durum</th>
                  <th className="px-4 py-3 font-medium text-right">Sayfa</th>
                  <th className="px-4 py-3 font-medium text-right">Kalite Puanı</th>
                  <th className="px-5 py-3 font-medium text-right">Tarih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filtered.map((s) => (
                  <tr
                    key={s.id}
                    className="group transition-colors hover:bg-[var(--elevated)]/50"
                  >
                    <td className="max-w-xs px-5 py-3.5">
                      <Link
                        href={`/scans/${s.id}`}
                        className="inline-flex max-w-full items-center gap-1.5 font-mono text-xs text-foreground group-hover:text-accent"
                      >
                        <span className="truncate">{s.url}</span>
                        <ArrowUpRight className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-muted-foreground tabular-nums">
                      {s.pagesScanned} / {s.maxPages}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums">
                      {s.score !== null ? (
                        <span
                          className={
                            s.score >= 80
                              ? 'text-emerald-400'
                              : s.score >= 55
                                ? 'text-amber-400'
                                : 'text-rose-400'
                          }
                        >
                          {s.score} / 100
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs text-muted-foreground whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3" />
                        {new Date(s.createdAt).toLocaleString('tr-TR')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
