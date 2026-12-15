'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Bot,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  GitCompare,
  Radio,
  Square,
} from 'lucide-react';
import {
  computeQualityScore,
  sortFindingsByPriority,
  type FindingCategory,
  type FindingSummary,
  type ScanDetail,
  type ScanDiffResult,
  type ScanProgressEvent,
  type Severity,
} from '@webizci/shared';
import { HttpBadge, SeverityBadge, StatusBadge } from '@/components/badges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { api } from '@/lib/api';

const CATEGORY_LABELS: Record<FindingCategory, string> = {
  BROKEN_LINK: 'Kırık Bağlantı',
  TECHNICAL: 'Teknik',
  SEO: 'SEO',
  PERFORMANCE: 'Performans',
  ACCESSIBILITY: 'Erişilebilirlik',
  VISUAL: 'Görsel',
  MOBILE: 'Mobil',
  UX: 'Kullanıcı Deneyimi',
  SECURITY: 'Güvenlik',
};

const PERSONA_LABELS: Record<string, string> = {
  novice: 'Acemi Kullanıcı',
  impatient: 'Sabırsız Kullanıcı',
  careless: 'Dikkatsiz Kullanıcı',
  mobile: 'Mobil Kullanıcı',
  keyboard: 'Klavye Kullanıcısı',
  slow_network: 'Yavaş Bağlantı',
};

type TabKey = 'findings' | 'personas' | 'pages';

export default function ScanPage() {
  const { id } = useParams<{ id: string }>();
  const [scan, setScan] = useState<ScanDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [tab, setTab] = useState<TabKey>('findings');
  const [severityFilter, setSeverityFilter] = useState<Severity | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<FindingCategory | 'ALL'>('ALL');
  const [expandedEvidence, setExpandedEvidence] = useState<Record<string, boolean>>({});
  const [diff, setDiff] = useState<ScanDiffResult | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    api
      .getScan(id)
      .then((data) => {
        setScan(data);
        if (data.status === 'COMPLETED') {
          api.getScanDiff(id).then(setDiff).catch(() => {});
        }
      })
      .catch((err: Error) => setError(err.message));
  }, [id]);

  async function onCancel() {
    setCancelling(true);
    try {
      const updated = await api.cancelScan(id);
      setScan((prev) => (prev ? { ...prev, status: updated.status } : prev));
    } finally {
      setCancelling(false);
    }
  }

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

  const quality = useMemo(() => {
    if (!scan) return { overall: 0, categories: [] };
    const computed = computeQualityScore(scan.findings);
    return {
      overall: scan.score ?? computed.overall,
      categories: scan.categoryScores?.length ? scan.categoryScores : computed.categories,
    };
  }, [scan]);

  const filteredFindings = useMemo(() => {
    if (!scan) return [];
    return sortFindingsByPriority(scan.findings).filter((f) => {
      if (severityFilter !== 'ALL' && f.severity !== severityFilter) return false;
      if (categoryFilter !== 'ALL' && f.category !== categoryFilter) return false;
      return true;
    });
  }, [scan, severityFilter, categoryFilter]);

  if (error) return <p className="text-destructive">{error}</p>;
  if (!scan) return <p className="text-muted-foreground">Yükleniyor…</p>;

  const scoreTone =
    quality.overall >= 80
      ? 'text-emerald-600'
      : quality.overall >= 55
        ? 'text-amber-600'
        : 'text-destructive';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
        >
          <ArrowLeft className="size-4" /> Yeni tarama
        </Link>
        <div className="flex items-center gap-2">
          {!finished && (
            <Button variant="destructive" size="sm" onClick={onCancel} disabled={cancelling}>
              <Square className="size-3.5" /> {cancelling ? 'İptal ediliyor…' : 'Taramayı İptal Et'}
            </Button>
          )}
          {scan.hasReport && (
            <Button asChild size="sm">
              <a href={api.reportUrl(scan.id)} target="_blank" rel="noreferrer">
                <Download className="size-4" /> PDF Raporu İndir
              </a>
            </Button>
          )}
        </div>
      </div>

      {/* Üst özet + Kalite puanı */}
      <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-xl break-all">
                <a href={scan.url} target="_blank" rel="noreferrer" className="hover:underline">
                  {scan.url}
                </a>
                <ExternalLink className="size-4 shrink-0 text-muted-foreground" />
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
              tarandı · {scan.findings.length} bulgu · {scan.personaRuns?.length ?? 0} sanal
              kullanıcı profili
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Progress value={percent} />
            {scan.error && <p className="text-sm text-destructive">{scan.error}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">Kalite Puanı</CardTitle>
          </CardHeader>
          <CardContent className="flex items-baseline gap-2">
            <span className={`text-4xl font-bold tabular-nums ${scoreTone}`}>
              {quality.overall}
            </span>
            <span className="text-sm text-muted-foreground">/ 100</span>
          </CardContent>
        </Card>
      </div>

      {/* Sürüm karşılaştırması (Görev 50) */}
      {diff && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <GitCompare className="size-4 text-primary" /> Önceki Tarama ile Karşılaştırma
            </CardTitle>
            <CardDescription>
              Önceki tarama: {new Date(diff.previousCreatedAt).toLocaleString('tr-TR')}
              {diff.scoreDelta !== null &&
                ` · Puan farkı: ${diff.scoreDelta >= 0 ? `+${diff.scoreDelta}` : diff.scoreDelta}`}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-4 text-sm">
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">Yeni Hata</div>
              <div className="text-2xl font-bold text-destructive">{diff.added.length}</div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">Devam Eden</div>
              <div className="text-2xl font-bold text-amber-600">{diff.persisting.length}</div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">Giderilen</div>
              <div className="text-2xl font-bold text-emerald-600">{diff.fixed.length}</div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">Kapsam Dışı</div>
              <div className="text-2xl font-bold text-muted-foreground">
                {diff.outOfScope.length}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Kategori grafikleri */}
      <Card>
        <CardHeader>
          <CardTitle>Kategori Puanları</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quality.categories.map((c) => (
              <div key={c.category} className="space-y-1 rounded-lg border p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{CATEGORY_LABELS[c.category]}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {c.score}/100 ({c.findingsCount})
                  </span>
                </div>
                <Progress value={c.score} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Sekmeler */}
      <div className="flex gap-2 border-b pb-2">
        <Button
          variant={tab === 'findings' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setTab('findings')}
        >
          Bulgular ({scan.findings.length})
        </Button>
        <Button
          variant={tab === 'personas' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setTab('personas')}
        >
          <Bot className="size-4" /> Sanal Kullanıcılar ({scan.personaRuns?.length ?? 0})
        </Button>
        <Button
          variant={tab === 'pages' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setTab('pages')}
        >
          Sayfalar ({scan.pages.length})
        </Button>
      </div>

      {/* Bulgular sekmesi */}
      {tab === 'findings' && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Önceliklendirilmiş Bulgular ({filteredFindings.length})</CardTitle>
              <div className="flex flex-wrap gap-2 text-xs">
                <select
                  aria-label="Önem filtresi"
                  className="rounded-md border bg-background px-2 py-1"
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value as Severity | 'ALL')}
                >
                  <option value="ALL">Tüm önemler</option>
                  <option value="CRITICAL">Kritik</option>
                  <option value="HIGH">Yüksek</option>
                  <option value="MEDIUM">Orta</option>
                  <option value="LOW">Düşük</option>
                  <option value="INFO">Bilgi</option>
                </select>
                <select
                  aria-label="Kategori filtresi"
                  className="rounded-md border bg-background px-2 py-1"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as FindingCategory | 'ALL')}
                >
                  <option value="ALL">Tüm kategoriler</option>
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {filteredFindings.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">Bu filtreye uyan bulgu yok.</p>
            ) : (
              <ul className="divide-y">
                {filteredFindings.map((f) => {
                  const open = Boolean(expandedEvidence[f.id]);
                  return (
                    <li key={f.id} className="space-y-1.5 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={f.severity} />
                        <Badge variant="outline">{CATEGORY_LABELS[f.category]}</Badge>
                        {f.persona && (
                          <Badge variant="secondary">{PERSONA_LABELS[f.persona] ?? f.persona}</Badge>
                        )}
                        <span className="font-medium">{f.title}</span>
                      </div>
                      <p className="text-sm text-muted-foreground break-words">{f.description}</p>
                      {f.pageUrl && (
                        <p className="text-xs text-muted-foreground break-all">Sayfa: {f.pageUrl}</p>
                      )}
                      {f.recommendation && (
                        <p className="rounded-md bg-muted/60 p-2 text-sm break-words">
                          <span className="font-medium">Çözüm Önerisi:</span> {f.recommendation}
                        </p>
                      )}
                      {f.evidence && f.evidence.length > 0 && (
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedEvidence((prev) => ({ ...prev, [f.id]: !prev[f.id] }))
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                          >
                            {open ? (
                              <ChevronDown className="size-3.5" />
                            ) : (
                              <ChevronRight className="size-3.5" />
                            )}
                            Kanıtları göster ({f.evidence.length})
                          </button>
                          {open && (
                            <div className="mt-2 space-y-2 rounded-md border bg-muted/30 p-3">
                              {f.evidence.map((ev) => (
                                <div key={ev.id} className="space-y-1">
                                  <Badge variant="outline">{ev.type}</Badge>
                                  {ev.type === 'SCREENSHOT' && ev.hasFile && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={api.evidenceUrl(scan.id, ev.id)}
                                      alt="Hata ekran görüntüsü"
                                      className="max-h-72 rounded border"
                                    />
                                  )}
                                  {ev.type === 'TRACE' && ev.hasFile && (
                                    <a
                                      href={api.evidenceUrl(scan.id, ev.id)}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="block text-xs text-primary hover:underline"
                                    >
                                      Ajan eylem izini (JSON) aç
                                    </a>
                                  )}
                                  {ev.data && (
                                    <pre className="max-h-40 overflow-auto rounded bg-background p-2 text-xs">
                                      {JSON.stringify(ev.data, null, 2)}
                                    </pre>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {/* Sanal kullanıcılar sekmesi */}
      {tab === 'personas' && (
        <div className="grid gap-4 md:grid-cols-2">
          {(scan.personaRuns ?? []).length === 0 ? (
            <Card className="md:col-span-2">
              <CardContent className="py-6 text-sm text-muted-foreground">
                Henüz sanal kullanıcı çalıştırması tamamlanmadı.
              </CardContent>
            </Card>
          ) : (
            scan.personaRuns.map((run) => {
              const pFindings = scan.findings.filter((f) => f.persona === run.persona);
              return (
                <Card key={run.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base">
                        {PERSONA_LABELS[run.persona] ?? run.persona}
                      </CardTitle>
                      <StatusBadge status={run.status} />
                    </div>
                    <CardDescription>
                      {run.steps} adım · {run.findingsCount} bulgu
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {pFindings.length === 0 ? (
                      <p className="text-sm text-muted-foreground">Bu profilde hata bulunmadı.</p>
                    ) : (
                      <ul className="space-y-1.5 text-sm">
                        {pFindings.map((f) => (
                          <li key={f.id} className="flex items-center gap-2">
                            <SeverityBadge severity={f.severity} />
                            <span className="truncate">{f.title}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Sayfalar sekmesi */}
      {tab === 'pages' && (
        <Card>
          <CardHeader>
            <CardTitle>Taranan Sayfalar</CardTitle>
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
      )}

      {logs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Canlı Günlük</CardTitle>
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
    case 'finding': {
      const findings: FindingSummary[] = [...scan.findings, e.finding];
      return { ...scan, findings };
    }
    case 'done':
      return { ...scan, status: e.status, error: e.error ?? scan.error };
    default:
      return scan;
  }
}
