'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ScanSummary } from '@webizci/shared';
import { StatusBadge } from '@/components/badges';
import { api } from '@/lib/api';

export function RecentScans() {
  const [scans, setScans] = useState<ScanSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listScans()
      .then(setScans)
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) {
    return (
      <p className="text-sm text-muted-foreground">
        API&apos;ye bağlanılamadı ({error}). <code>npm run dev:api</code> çalışıyor mu?
      </p>
    );
  }
  if (!scans) return <p className="text-sm text-muted-foreground">Yükleniyor…</p>;
  if (scans.length === 0) {
    return <p className="text-sm text-muted-foreground">Henüz tarama yok.</p>;
  }

  return (
    <ul className="divide-y">
      {scans.map((s) => (
        <li key={s.id}>
          <Link
            href={`/scans/${s.id}`}
            className="flex items-center justify-between gap-4 py-3 hover:bg-accent/50"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">{s.url}</p>
              <p className="text-xs text-muted-foreground">
                {new Date(s.createdAt).toLocaleString('tr-TR')} · {s.pagesScanned} sayfa
              </p>
            </div>
            <StatusBadge status={s.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
