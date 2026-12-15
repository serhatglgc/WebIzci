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
  Search,
  Sparkles,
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
import { ScoreGauge } from '@/components/score-gauge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { api } from '@/lib/api';
import { DEMO_DIFF, DEMO_SCAN } from '@/lib/demo-scan';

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
  slow_network: 'Yavaş Bağlantı (3G)',
};

type TabKey = 'findings' | 'personas' | 'pages';

export default function ScanPage() {
  const { id } = useParams<{ id: string }>();
  const isDemo = id === 'demo';
  const [scan, setScan] = useState<ScanDetail | null>(isDemo ? DEMO_SCAN : null);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [tab, setTab] = useState<TabKey>('findings');
  const [severityFilter, setSeverityFilter] = useState<Severity | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<FindingCategory | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedEvidence, setExpandedEvidence] = useState<Record<string, boolean>>({});
  const [diff, setDiff] = useState<ScanDiffResult | null>(isDemo ? DEMO_DIFF : null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (isDemo) return;
    api
      .getScan(id)
      .then((data) => {
        setScan(data);
        if (data.status === 'COMPLETED') {
          api.getScanDiff(id).then(setDiff).catch(() => {});
        }
      })
      .catch((err: Error) => setError(err.message));
  }, [id, isDemo]);

  async function onCancel() {
    if (isDemo) return;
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
    if (isDemo || !scan || finished) return;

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
  }, [id, isDemo, !!scan, finished]);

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

  const severityCounts = useMemo(() => {
    const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    for (const f of scan?.findings ?? []) {
      if (f.severity in counts) counts[f.severity as keyof typeof counts]++;
    }
    return counts;
  }, [scan]);

  const filteredFindings = useMemo(() => {
    if (!scan) return [];
    const q = searchQuery.trim().toLowerCase();
    return sortFindingsByPriority(scan.findings).filter((f) => {
      if (severityFilter !== 'ALL' && f.severity !== severityFilter) return false;
      if (categoryFilter !== 'ALL' && f.category !== categoryFilter) return false;
      if (q && !`${f.title} ${f.description} ${f.pageUrl ?? ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [scan, severityFilter, categoryFilter, searchQuery]);

  if (error) {
    return (
      <Card className="border-rose-200 bg-rose-50/50">
        <CardContent className="py-8 text-center space-y-3">
          <p className="font-semibold text-rose-700">{error}</p>
          <Button asChild size="sm" variant="outline">
            <Link href="/">Panele Dön</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }
  if (!scan) return <p className="text-muted-foreground">Tarama verileri yükleniyor…</p>;

  return (
    <div className="space-y-6">
      {isDemo && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/90 px-4 py-2.5 text-xs text-indigo-800">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Sparkles className="size-3.5" />
            Örnek Denetim Raporu — Gerçek benchmark çıktılarından derlenmiş etkileşimli önizleme
          </span>
          <Link href="/" className="font-semibold underline">
            Kendi URL&apos;ni tara →
          </Link>
        </div>
      )}

      {/* Üst gezinme + eylemler */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-slate-900"
        >
          <ArrowLeft className="size-4" /> Yeni tarama
        </Link>
        <div className="flex items-center gap-2">
          {!finished && !isDemo && (
            <Button variant="destructive" size="sm" onClick={onCancel} disabled={cancelling}>
              <Square className="size-3.5" /> {cancelling ? 'İptal ediliyor…' : 'Taramayı İptal Et'}
            </Button>
          )}
          {scan.hasReport && (
            <Button asChild size="sm" className="bg-indigo-600 hover:bg-indigo-700">
              <a href={api.reportUrl(scan.id)} target="_blank" rel="noreferrer">
                <Download className="size-4" /> PDF Raporu İndir
              </a>
            </Button>
          )}
        </div>
      </div>

      {/* Üst özet + dairesel kalite göstergesi */}
      <div className="grid gap-4 lg:grid-cols-[1.65fr_1fr]">
        <Card className="shadow-sm">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl break-all">
                <a href={scan.url} target="_blank" rel="noreferrer" className="hover:text-indigo-700 hover:underline">
                  {scan.url}
                </a>
                <ExternalLink className="size-4 shrink-0 text-muted-foreground" />
              </CardTitle>
              <div className="flex items-center gap-2">
                {live && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">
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
          <CardContent className="space-y-4">
            <Progress value={percent} />
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-lg border-l-4 border-l-rose-600 border bg-white px-3 py-2">
                <div className="text-[11px] font-medium text-muted-foreground">Kritik</div>
                <div className="text-xl font-bold text-rose-600 tabular-nums">{severityCounts.CRITICAL}</div>
              </div>
              <div className="rounded-lg border-l-4 border-l-orange-500 border bg-white px-3 py-2">
                <div className="text-[11px] font-medium text-muted-foreground">Yüksek</div>
                <div className="text-xl font-bold text-orange-600 tabular-nums">{severityCounts.HIGH}</div>
              </div>
              <div className="rounded-lg border-l-4 border-l-amber-500 border bg-white px-3 py-2">
                <div className="text-[11px] font-medium text-muted-foreground">Orta</div>
                <div className="text-xl font-bold text-amber-600 tabular-nums">{severityCounts.MEDIUM}</div>
              </div>
              <div className="rounded-lg border-l-4 border-l-sky-500 border bg-white px-3 py-2">
                <div className="text-[11px] font-medium text-muted-foreground">Düşük</div>
                <div className="text-xl font-bold text-sky-600 tabular-nums">{severityCounts.LOW}</div>
              </div>
            </div>
            {scan.error && <p className="text-sm text-destructive">{scan.error}</p>}
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-center shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-muted-foreground">
              Genel Kalite Puanı
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScoreGauge score={quality.overall} />
          </CardContent>
        </Card>
      </div>

      {/* Sürüm karşılaştırması */}
      {diff && (
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <GitCompare className="size-4 text-indigo-600" /> Önceki Tarama ile Sürüm Karşılaştırması
            </CardTitle>
            <CardDescription>
              Önceki tarama: {new Date(diff.previousCreatedAt).toLocaleString('tr-TR')}
              {diff.scoreDelta !== null && (
                <span
                  className={`ml-2 font-semibold ${
                    diff.scoreDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  Puan değişimi: {diff.scoreDelta >= 0 ? `+${diff.scoreDelta}` : diff.scoreDelta}
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-4 text-sm">
            <div className="rounded-xl border bg-rose-50/40 p-3">
              <div className="text-xs text-muted-foreground">Yeni Hata</div>
              <div className="text-2xl font-bold text-rose-600 tabular-nums">{diff.added.length}</div>
            </div>
            <div className="rounded-xl border bg-amber-50/40 p-3">
              <div className="text-xs text-muted-foreground">Devam Eden</div>
              <div className="text-2xl font-bold text-amber-600 tabular-nums">{diff.persisting.length}</div>
            </div>
            <div className="rounded-xl border bg-emerald-50/40 p-3">
              <div className="text-xs text-muted-foreground">Giderilen</div>
              <div className="text-2xl font-bold text-emerald-600 tabular-nums">{diff.fixed.length}</div>
            </div>
            <div className="rounded-xl border bg-slate-50 p-3">
              <div className="text-xs text-muted-foreground">Kapsam Dışı</div>
              <div className="text-2xl font-bold text-slate-600 tabular-nums">
                {diff.outOfScope.length}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tıklanabilir Kategori Grafikleri */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Kategori Puanları</CardTitle>
          <CardDescription>Filtrelemek için herhangi bir kategoriye tıklayın</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quality.categories.map((c) => {
              const selected = categoryFilter === c.category;
              return (
                <button
                  key={c.category}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(selected ? 'ALL' : c.category);
                    setTab('findings');
                  }}
                  className={`space-y-1.5 rounded-xl border p-3 text-left transition-all hover:border-indigo-300 hover:shadow-xs ${
                    selected ? 'border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-500/20' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">{CATEGORY_LABELS[c.category]}</span>
                    <span className="tabular-nums text-xs font-medium text-muted-foreground">
                      {c.score}/100 · {c.findingsCount} bulgu
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        c.score >= 80
                          ? 'bg-emerald-500'
                          : c.score >= 55
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                      }`}
                      style={{ width: `${c.score}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Sekmeler */}
      <div className="flex flex-wrap gap-2 border-b pb-2">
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
        <Card className="shadow-sm">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>Önceliklendirilmiş Bulgular ({filteredFindings.length})</CardTitle>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Bulgu ara…"
                    className="h-8 w-44 pl-8 text-xs"
                  />
                </div>
                <select
                  aria-label="Önem filtresi"
                  className="h-8 rounded-md border bg-background px-2"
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
                  className="h-8 rounded-md border bg-background px-2"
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
              <p className="py-6 text-center text-sm text-muted-foreground">
                Bu filtreye uyan bulgu yok.
              </p>
            ) : (
              <ul className="space-y-3">
                {filteredFindings.map((f) => {
                  const open = Boolean(expandedEvidence[f.id]);
                  return (
                    <li key={f.id} className="space-y-2 rounded-xl border bg-white p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={f.severity} />
                        <Badge variant="outline">{CATEGORY_LABELS[f.category]}</Badge>
                        {f.persona && (
                          <Badge variant="secondary">{PERSONA_LABELS[f.persona] ?? f.persona}</Badge>
                        )}
                        <span className="font-semibold text-slate-900">{f.title}</span>
                      </div>
                      <p className="text-sm text-slate-600 break-words">{f.description}</p>
                      {f.pageUrl && (
                        <p className="font-mono text-[11px] text-muted-foreground break-all">
                          {f.pageUrl}
                        </p>
                      )}
                      {f.recommendation && (
                        <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 px-3 py-2 text-sm text-slate-800 break-words">
                          <span className="font-semibold text-indigo-800">Çözüm Önerisi:</span>{' '}
                          {f.recommendation}
                        </div>
                      )}
                      {f.evidence && f.evidence.length > 0 && (
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedEvidence((prev) => ({ ...prev, [f.id]: !prev[f.id] }))
                            }
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                          >
                            {open ? (
                              <ChevronDown className="size-3.5" />
                            ) : (
                              <ChevronRight className="size-3.5" />
                            )}
                            Kanıtları göster ({f.evidence.length})
                          </button>
                          {open && (
                            <div className="mt-2 space-y-2 rounded-lg border bg-slate-50 p-3">
                              {f.evidence.map((ev) => (
                                <div key={ev.id} className="space-y-1.5">
                                  <Badge variant="outline">{ev.type}</Badge>
                                  {ev.type === 'SCREENSHOT' && ev.hasFile && !isDemo && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={api.evidenceUrl(scan.id, ev.id)}
                                      alt="Hata ekran görüntüsü"
                                      className="max-h-72 rounded-lg border"
                                    />
                                  )}
                                  {ev.type === 'TRACE' && ev.hasFile && !isDemo && (
                                    <a
                                      href={api.evidenceUrl(scan.id, ev.id)}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="block text-xs font-medium text-indigo-600 hover:underline"
                                    >
                                      Ajan eylem izini (JSON) aç
                                    </a>
                                  )}
                                  {ev.data && (
                                    <pre className="max-h-44 overflow-auto rounded-md border bg-white p-2.5 font-mono text-xs">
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
                <Card key={run.id} className="shadow-sm">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base">
                        {PERSONA_LABELS[run.persona] ?? run.persona}
                      </CardTitle>
                      <StatusBadge status={run.status} />
                    </div>
                    <CardDescription>
                      {run.steps} adım yürütüldü · {run.findingsCount} bulgu
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {pFindings.length === 0 ? (
                      <p className="text-sm text-emerald-700">Bu profilde hata tespit edilmedi.</p>
                    ) : (
                      <ul className="space-y-2 text-sm">
                        {pFindings.map((f) => (
                          <li key={f.id} className="flex items-center gap-2">
                            <SeverityBadge severity={f.severity} />
                            <span className="truncate font-medium">{f.title}</span>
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
        <Card className="shadow-sm">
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
                  <tr key={p.id} className="border-b last:border-0 hover:bg-slate-50/70">
                    <td className="py-2.5 pr-4">
                      <HttpBadge code={p.statusCode} error={p.error} />
                    </td>
                    <td className="max-w-xs truncate py-2.5 pr-4 font-mono text-xs" title={p.url}>
                      {p.url}
                    </td>
                    <td className="max-w-xs truncate py-2.5 pr-4 text-muted-foreground">
                      {p.title ?? '—'}
                    </td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">
                      {p.loadTimeMs !== null ? `${p.loadTimeMs} ms` : '—'}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">{p.depth}</td>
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
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>Canlı Günlük</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="max-h-48 overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-100">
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
