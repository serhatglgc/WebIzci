'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, Radio } from 'lucide-react';
import type { ScanDetail, ScanProgressEvent } from '@webizci/shared';
import { HttpBadge, SeverityBadge, StatusBadge } from '@/components/badges';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { api } from '@/lib/api';

export default function ScanPage() {
  const { id } = useParams<{ id: string }>();
  const [scan, setScan] = useState<ScanDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  // İlk yükleme
  useEffect(() => {
    api
      .getScan(id)
      .then(setScan)
      .catch((err: Error) => setError(err.message));
  }, [id]);

  // Canlı ilerleme (SSE)
  const finished = scan && ['COMPLETED', 'FAILED', 'CANCELLED'].includes(scan.status);
  useEffect(() => {
    if (!scan || finished) return;

    const source = new EventSource(api.eventsUrl(id));
    source.onopen = () => setLive(true);
    source.onerror = () => setLive(false);
    source.onmessage = (msg) => {
      const event = JSON.parse(msg.data) as ScanProgressEvent;
      setScan((prev) => (prev ? applyEvent(prev, event) : prev));
      if (event.type === 'log') setLogs((l) => [...l.slice(-49), event.message]);
      if (event.type === 'done') {
        source.close();
        setLive(false);
        api.getScan(id).then(setScan).catch(() => {});
      }
    };
    return () => source.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, !!scan, finished]);

  const percent = useMemo(() => {
    if (!scan) return 0;
    if (finished) return 100;
    const target = Math.min(scan.maxPages, Math.max(scan.pagesFound, 1));
    return (scan.pagesScanned / target) * 100;
  }, [scan, finished]);

  if (error) return <p className="text-destructive">{error}</p>;
  if (!scan) return <p className="text-muted-foreground">Yükleniyor…</p>;

  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeft className="size-4" /> Yeni tarama
      </Link>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-xl">
              <a href={scan.url} target="_blank" rel="noreferrer" className="hover:underline">
                {scan.url}
              </a>
              <ExternalLink className="size-4 text-muted-foreground" />
            </CardTitle>
            <div className="flex items-center gap-2">
              {live && (
                <span className="flex items-center gap-1 text-xs text-sky-700">
                  <Radio className="size-3 animate-pulse" /> canlı
                </span>
              )}
              <StatusBadge status={scan.status} />
            </div>
          </div>
          <CardDescription>
            {scan.pagesScanned} / {Math.min(scan.maxPages, Math.max(scan.pagesFound, 1))} sayfa
            tarandı · {scan.pagesFound} sayfa keşfedildi · derinlik ≤ {scan.maxDepth}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Progress value={percent} />
          {scan.error && <p className="text-sm text-destructive">{scan.error}</p>}
        </CardContent>
      </Card>

      {scan.findings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Bulgular ({scan.findings.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {scan.findings.map((f) => (
                <li key={f.id} className="space-y-1 py-3">
                  <div className="flex items-center gap-2">
                    <SeverityBadge severity={f.severity} />
                    <span className="font-medium">{f.title}</span>
                  </div>
                  <p className="text-sm text-muted-foreground break-all">{f.description}</p>
                  {f.recommendation && (
                    <p className="text-sm">
                      <span className="font-medium">Öneri:</span> {f.recommendation}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Sayfalar</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 pr-4 font-medium">Durum</th>
                <th className="py-2 pr-4 font-medium">Adres</th>
                <th className="py-2 pr-4 font-medium">Başlık</th>
                <th className="py-2 pr-4 font-medium text-right">Süre</th>
                <th className="py-2 font-medium text-right">Derinlik</th>
              </tr>
            </thead>
            <tbody>
              {scan.pages.map((p) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="py-2 pr-4">
                    <HttpBadge code={p.statusCode} error={p.error} />
                  </td>
                  <td className="max-w-xs truncate py-2 pr-4" title={p.url}>
                    {p.url}
                  </td>
                  <td className="max-w-xs truncate py-2 pr-4 text-muted-foreground">
                    {p.title ?? '—'}
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums">
                    {p.loadTimeMs !== null ? `${p.loadTimeMs} ms` : '—'}
                  </td>
                  <td className="py-2 text-right tabular-nums">{p.depth}</td>
                </tr>
              ))}
              {scan.pages.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-muted-foreground">
                    Henüz sayfa taranmadı…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {logs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Günlük</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="max-h-48 overflow-auto rounded-md bg-muted p-3 text-xs">
              {logs.join('\n')}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function applyEvent(scan: ScanDetail, e: ScanProgressEvent): ScanDetail {
  switch (e.type) {
    case 'status':
      return { ...scan, status: e.status };
    case 'page': {
      const pages = scan.pages.some((p) => p.id === e.page.id)
        ? scan.pages.map((p) => (p.id === e.page.id ? e.page : p))
        : [...scan.pages, e.page];
      return { ...scan, pages, pagesScanned: e.pagesScanned, pagesFound: e.pagesFound };
    }
    case 'finding':
      return { ...scan, findings: [...scan.findings, e.finding] };
    case 'done':
      return { ...scan, status: e.status, error: e.error ?? scan.error };
    default:
      return scan;
  }
}
