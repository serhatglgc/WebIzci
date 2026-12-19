'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  GitCompare,
  Globe,
  Search,
  Square,
  Terminal,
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
import { FindingDrawer } from '@/components/finding-drawer';
import { ScoreGauge } from '@/components/score-gauge';
import { useToast } from '@/components/toast';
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

const ACTIVE_MODULES = [
  'Sayfa Keşfi',
  'Teknik & Güvenlik',
  'Görsel & Mobil',
  'WCAG (axe-core)',
  '6 Sanal Kullanıcı',
  'PB-ABD Adaptif',
];

type TabKey = 'findings' | 'personas' | 'pages';

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function ScanPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const isDemo = id === 'demo';
  const [scan, setScan] = useState<ScanDetail | null>(isDemo ? DEMO_SCAN : null);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [tab, setTab] = useState<TabKey>('findings');
  const [severityFilter, setSeverityFilter] = useState<Severity | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<FindingCategory | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFinding, setSelectedFinding] = useState<FindingSummary | null>(null);
  const [diff, setDiff] = useState<ScanDiffResult | null>(isDemo ? DEMO_DIFF : null);
  const [cancelling, setCancelling] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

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

  const finished = Boolean(scan && ['COMPLETED', 'FAILED', 'CANCELLED'].includes(scan.status));
  const isLiveRunning = Boolean(scan && !finished);

  // Canlı geçen süre sayacı (yalnızca gerçek başlangıç zamanından)
  useEffect(() => {
    if (!scan) return;
    const baseMs = new Date(scan.startedAt ?? scan.createdAt).getTime();
    if (finished) {
      const endMs = scan.finishedAt ? new Date(scan.finishedAt).getTime() : Date.now();
      setElapsedSec(Math.max(0, Math.round((endMs - baseMs) / 1000)));
      return;
    }
    const update = () => setElapsedSec(Math.max(0, Math.round((Date.now() - baseMs) / 1000)));
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [scan, finished]);

  // SSE canlı ilerleme + yedek durum senkronizasyonu (F5 gerektirmeden raporun anında yüklenmesi için)
  useEffect(() => {
    if (isDemo || !scan || finished) return;

    let cancelled = false;
    const syncFullScan = () => {
      api
        .getScan(id)
        .then((fresh) => {
          if (cancelled) return;
          setScan(fresh);
          if (fresh.status === 'COMPLETED') {
            toast('Denetim tamamlandı, rapor hazır.', 'success');
            api.getScanDiff(id).then((d) => {
              if (!cancelled) setDiff(d);
            }).catch(() => {});
          }
        })
        .catch(() => {});
    };

    const source = new EventSource(api.eventsUrl(id));
    source.onopen = () => setLive(true);
    source.onerror = () => setLive(false);
    source.onmessage = (msg) => {
      const event = JSON.parse(msg.data) as ScanProgressEvent;
      if (event.type === 'log') {
        const ts = new Date().toLocaleTimeString('tr-TR', { hour12: false });
        setLogs((l) => [...l.slice(-59), `[${ts}] ${event.message}`]);
        return;
      }

      const isTerminal =
        event.type === 'done' ||
        (event.type === 'status' && ['COMPLETED', 'FAILED', 'CANCELLED'].includes(event.status));

      if (isTerminal) {
        source.close();
        setLive(false);
        syncFullScan();
        return;
      }

      setScan((prev) => (prev ? applyEvent(prev, event) : prev));
    };

    // SSE kesilirse veya tarama çok hızlı biterse 4 sn'de bir veritabanından senkronize et
    const poll = setInterval(() => {
      api
        .getScan(id)
        .then((fresh) => {
          if (cancelled) return;
          if (['COMPLETED', 'FAILED', 'CANCELLED'].includes(fresh.status)) {
            clearInterval(poll);
            source.close();
            setLive(false);
            setScan(fresh);
            if (fresh.status === 'COMPLETED') {
              toast('Denetim tamamlandı, rapor hazır.', 'success');
              api.getScanDiff(id).then((d) => {
                if (!cancelled) setDiff(d);
              }).catch(() => {});
            }
          }
        })
        .catch(() => {});
    }, 4_000);

    return () => {
      cancelled = true;
      clearInterval(poll);
      source.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isDemo, !!scan, finished]);

  async function onCancel() {
    if (isDemo) return;
    setCancelling(true);
    try {
      const updated = await api.cancelScan(id);
      setScan((prev) => (prev ? { ...prev, status: updated.status } : prev));
      toast('Tarama iptal edildi.', 'info');
    } catch {
      toast('Tarama iptal edilirken hata oluştu.', 'error');
    } finally {
      setCancelling(false);
    }
  }

  const progressKnown = Boolean(scan && scan.pagesFound > 0);
  const percent = useMemo(() => {
    if (!scan) return 0;
    if (finished) return 100;
    if (scan.pagesFound <= 0) return 0;
    const target = Math.min(scan.maxPages, Math.max(scan.pagesFound, 1));
    return Math.min(96, (scan.pagesScanned / target) * 100);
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

  const sortedFindings = useMemo(() => (scan ? sortFindingsByPriority(scan.findings) : []), [scan]);

  const topActions = useMemo(() => sortedFindings.slice(0, 3), [sortedFindings]);

  const filteredFindings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedFindings.filter((f) => {
      if (severityFilter !== 'ALL' && f.severity !== severityFilter) return false;
      if (categoryFilter !== 'ALL' && f.category !== categoryFilter) return false;
      if (q && !`${f.title} ${f.description} ${f.pageUrl ?? ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [sortedFindings, severityFilter, categoryFilter, searchQuery]);

  if (error) {
    return (
      <div className="py-16">
        <Card className="mx-auto max-w-md border-rose-500/30">
          <CardContent className="space-y-4 py-8 text-center">
            <p className="text-sm font-medium text-rose-400">{error}</p>
            <Button asChild size="sm" variant="outline">
              <Link href="/">Denetim Paneline Dön</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!scan) {
    return (
      <div className="space-y-4 py-10">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-[var(--surface)]" />
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="h-44 animate-pulse rounded-xl bg-[var(--surface)] lg:col-span-2" />
          <div className="h-44 animate-pulse rounded-xl bg-[var(--surface)]" />
        </div>
        <div className="h-64 animate-pulse rounded-xl bg-[var(--surface)]" />
      </div>
    );
  }

  // =========================================================================
  // 1. CANLI DENETİM EKRANI (QUEUED / RUNNING)
  // =========================================================================
  if (isLiveRunning) {
    return (
      <div className="space-y-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" /> Denetim Paneli
          </Link>
          <Button variant="destructive" size="sm" onClick={onCancel} disabled={cancelling}>
            <Square className="size-3" /> {cancelling ? 'Durduruluyor…' : 'Taramayı İptal Et'}
          </Button>
        </div>

        {/* Canlı başlık + ilerleme */}
        <Card className="overflow-hidden border-primary/30">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="relative flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/40 bg-primary/10">
                  <Activity className="size-4 text-accent animate-pulse-soft" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="truncate font-mono text-sm font-semibold text-foreground sm:text-base">
                      {scan.url}
                    </h1>
                    <StatusBadge status={scan.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {live ? 'Canlı veri akışı bağlı (SSE)' : 'Tarama durumu izleniyor…'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-border bg-[var(--background)] px-3 py-1.5 font-mono text-xs text-foreground">
                <Clock className="size-3.5 text-accent" />
                <span className="tabular-nums">{formatElapsed(elapsedSec)}</span>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <Progress value={percent} indeterminate={!progressKnown} />

            {/* Canlı KPI şeridi */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-border bg-[var(--background)] p-3">
                <span className="font-mono text-[10px] uppercase text-muted-foreground">
                  Taranan URL
                </span>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-foreground">
                  {scan.pagesScanned}
                  <span className="text-xs font-normal text-muted-foreground">
                    {' '}
                    / {scan.maxPages}
                  </span>
                </div>
              </div>
              <div className="rounded-lg border border-border bg-[var(--background)] p-3">
                <span className="font-mono text-[10px] uppercase text-muted-foreground">
                  Keşfedilen Sayfa
                </span>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-accent">
                  {scan.pagesFound}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-[var(--background)] p-3">
                <span className="font-mono text-[10px] uppercase text-muted-foreground">
                  Tespit Edilen Hata
                </span>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-rose-400">
                  {scan.findings.length}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-[var(--background)] p-3">
                <span className="font-mono text-[10px] uppercase text-muted-foreground">
                  Geçen Süre
                </span>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-foreground">
                  {formatElapsed(elapsedSec)}
                </div>
              </div>
            </div>

            {/* Aktif Analiz Modülleri */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="font-mono text-[10px] uppercase text-muted-foreground">
                Analiz hattı:
              </span>
              {ACTIVE_MODULES.map((mod) => (
                <span
                  key={mod}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-[var(--elevated)] px-2 py-0.5 text-[11px] text-muted-foreground"
                >
                  <span className="size-1.5 rounded-full bg-accent animate-pulse-soft" />
                  {mod}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* İki sütunlu canlı harita + işlem akışı */}
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Globe className="size-4 text-accent" /> Taranan Sayfalar ({scan.pages.length})
              </CardTitle>
              <CardDescription>Keşfedilen URL’ler anlık olarak listelenir</CardDescription>
            </CardHeader>
            <CardContent>
              {scan.pages.length === 0 ? (
                <p className="py-8 text-center font-mono text-xs text-muted-foreground">
                  İlk sayfa yükleniyor…
                </p>
              ) : (
                <ul className="max-h-72 divide-y divide-border/70 overflow-y-auto">
                  {scan.pages.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between gap-3 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <HttpBadge code={p.statusCode} error={p.error} />
                        <span className="truncate font-mono text-foreground" title={p.url}>
                          {p.url}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                        {p.loadTimeMs !== null ? `${p.loadTimeMs}ms` : '—'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Terminal className="size-4 text-primary" /> Canlı İşlem Akışı
              </CardTitle>
              <CardDescription>Tarayıcı ve ajan olay günlüğü</CardDescription>
            </CardHeader>
            <CardContent>
              <pre className="h-72 overflow-auto rounded-lg border border-border bg-[var(--background)] p-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
                {logs.length > 0 ? logs.join('\n') : 'Tarama işçisinden ilk olay bekleniyor…'}
              </pre>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. RAPOR VE DASHBOARD EKRANI (COMPLETED / FAILED / CANCELLED / DEMO)
  // =========================================================================
  return (
    <div className="space-y-6 py-8">
      {isDemo && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/8 px-4 py-2.5 text-xs">
          <span className="font-medium text-foreground">
            Örnek denetim raporu — Gerçek benchmark verilerinden oluşturulmuş etkileşimli önizleme.
          </span>
          <Link href="/" className="font-semibold text-accent hover:underline">
            Kendi URL&apos;ni denetle →
          </Link>
        </div>
      )}

      {/* Üst başlık + PDF */}
      <div className="flex flex-col justify-between gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-center">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground">
              Denetim Paneli
            </Link>
            <ChevronRight className="size-3.5" />
            <span>Kalite Raporu</span>
            <StatusBadge status={scan.status} />
          </div>
          <h1 className="flex items-center gap-2 font-mono text-lg font-semibold text-foreground sm:text-xl break-all">
            <a href={scan.url} target="_blank" rel="noreferrer" className="hover:text-accent hover:underline">
              {scan.url}
            </a>
            <ExternalLink className="size-4 shrink-0 text-muted-foreground" />
          </h1>
          <p className="text-xs text-muted-foreground">
            {new Date(scan.createdAt).toLocaleString('tr-TR')} · {scan.pagesScanned} sayfa ·{' '}
            {scan.findings.length} bulgu · {scan.personaRuns?.length ?? 0} sanal kullanıcı · süre{' '}
            <span className="font-mono">{formatElapsed(elapsedSec)}</span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/">Yeni Denetim</Link>
          </Button>
          {scan.hasReport && (
            <Button asChild size="sm">
              <a href={api.reportUrl(scan.id)} target="_blank" rel="noreferrer">
                <Download className="size-3.5" /> PDF İndir
              </a>
            </Button>
          )}
        </div>
      </div>

      {scan.error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">
          {scan.error}
        </div>
      )}

      {/* İlk 5 saniye özeti: Kalite Puanı + Önem Dağılımı + Öncelikli Aksiyonlar */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="justify-center lg:col-span-4">
          <CardHeader className="pb-1">
            <CardTitle className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Genel Kalite Puanı
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScoreGauge score={quality.overall} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader className="pb-1">
            <CardTitle className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Önem Dağılımı
            </CardTitle>
            <CardDescription>Filtrelemek için bir seviyeye tıklayın</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2.5">
            {(
              [
                { key: 'CRITICAL', label: 'Kritik', color: 'text-rose-400 border-rose-500/30' },
                { key: 'HIGH', label: 'Yüksek', color: 'text-orange-400 border-orange-500/30' },
                { key: 'MEDIUM', label: 'Orta', color: 'text-amber-400 border-amber-500/30' },
                { key: 'LOW', label: 'Düşük', color: 'text-sky-400 border-sky-500/30' },
              ] as const
            ).map((s) => {
              const active = severityFilter === s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => {
                    setSeverityFilter(active ? 'ALL' : s.key);
                    setTab('findings');
                  }}
                  className={`rounded-lg border bg-[var(--background)] px-3 py-2.5 text-left transition-all cursor-pointer ${
                    active ? 'border-primary ring-1 ring-primary/40' : s.color
                  }`}
                >
                  <div className="text-[11px] text-muted-foreground">{s.label}</div>
                  <div className={`mt-0.5 font-mono text-xl font-semibold tabular-nums ${s.color.split(' ')[0]}`}>
                    {severityCounts[s.key]}
                  </div>
                </button>
              );
            })}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader className="pb-1">
            <CardTitle className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Öncelikle Çözülmesi Gerekenler
            </CardTitle>
            <CardDescription>Detay ve kanıt için satıra tıklayın</CardDescription>
          </CardHeader>
          <CardContent>
            {topActions.length === 0 ? (
              <p className="py-4 text-sm text-emerald-400">Öncelikli hata tespit edilmedi.</p>
            ) : (
              <ul className="space-y-2">
                {topActions.map((f) => (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedFinding(f)}
                      className="group flex w-full items-center justify-between gap-2 rounded-lg border border-border/80 bg-[var(--background)] px-3 py-2 text-left transition-colors hover:border-primary/50 cursor-pointer"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <SeverityBadge severity={f.severity} />
                          <span className="truncate text-xs font-medium text-foreground">
                            {f.title}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Sürüm Karşılaştırması */}
      {diff && (
        <Card>
          <CardHeader className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <GitCompare className="size-4 text-accent" /> Önceki Denetimle Karşılaştırma
              </CardTitle>
              <CardDescription>
                Baz alınan tarama: {new Date(diff.previousCreatedAt).toLocaleString('tr-TR')}
              </CardDescription>
            </div>
            {diff.scoreDelta !== null && (
              <span
                className={`inline-flex items-center rounded-md border px-2.5 py-1 font-mono text-xs font-semibold ${
                  diff.scoreDelta >= 0
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-400'
                }`}
              >
                Skor değişimi: {diff.scoreDelta >= 0 ? `+${diff.scoreDelta}` : diff.scoreDelta}
              </span>
            )}
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-border bg-[var(--background)] p-3">
              <div className="text-xs text-muted-foreground">Yeni Hata</div>
              <div className="mt-0.5 font-mono text-xl font-semibold text-rose-400">
                {diff.added.length}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-[var(--background)] p-3">
              <div className="text-xs text-muted-foreground">Devam Eden</div>
              <div className="mt-0.5 font-mono text-xl font-semibold text-amber-400">
                {diff.persisting.length}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-[var(--background)] p-3">
              <div className="text-xs text-muted-foreground">Giderilen</div>
              <div className="mt-0.5 font-mono text-xl font-semibold text-emerald-400">
                {diff.fixed.length}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-[var(--background)] p-3">
              <div className="text-xs text-muted-foreground">Kapsam Dışı</div>
              <div className="mt-0.5 font-mono text-xl font-semibold text-muted-foreground">
                {diff.outOfScope.length}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Kategori Skorları */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm">Kategori Bazlı Skorlar</CardTitle>
            <CardDescription>Bulguları filtrelemek için bir kategori seçin</CardDescription>
          </div>
          {categoryFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className="text-xs font-medium text-accent hover:underline cursor-pointer"
            >
              Filtreyi temizle
            </button>
          )}
        </CardHeader>
        <CardContent>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {quality.categories.map((c) => {
              const selected = categoryFilter === c.category;
              const barColor =
                c.score >= 80
                  ? 'bg-emerald-400'
                  : c.score >= 55
                    ? 'bg-amber-400'
                    : 'bg-rose-400';
              return (
                <button
                  key={c.category}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(selected ? 'ALL' : c.category);
                    setTab('findings');
                  }}
                  className={`space-y-2 rounded-lg border p-3 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                      : 'border-border bg-[var(--background)] hover:border-foreground/20'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      {CATEGORY_LABELS[c.category]}
                    </span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {c.score}/100 · {c.findingsCount}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-border/80">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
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
      <div className="flex flex-wrap items-center gap-1 border-b border-border pb-2" role="tablist">
        {(
          [
            { key: 'findings', label: `Bulgular (${scan.findings.length})` },
            { key: 'personas', label: `Sanal Kullanıcılar (${scan.personaRuns?.length ?? 0})` },
            { key: 'pages', label: `Taranan Sayfalar (${scan.pages.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              tab === t.key
                ? 'bg-[var(--elevated)] text-foreground border border-border'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Sekme 1: Bulgular Tablosu (Drawer ile) */}
      {tab === 'findings' && (
        <Card>
          <CardHeader>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <CardTitle className="text-sm">
                Önceliklendirilmiş Bulgular ({filteredFindings.length})
              </CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Bulgu veya URL ara…"
                    className="h-8 w-48 pl-8 text-xs"
                    aria-label="Bulgu ara"
                  />
                </div>
                <select
                  aria-label="Önem filtresi"
                  className="h-8 rounded-lg border border-border bg-[var(--background)] px-2.5 text-xs text-foreground outline-none focus-visible:border-primary"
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
                  className="h-8 rounded-lg border border-border bg-[var(--background)] px-2.5 text-xs text-foreground outline-none focus-visible:border-primary"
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

          <CardContent className="p-0">
            {filteredFindings.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-muted-foreground">
                Seçilen filtrelere uyan bulgu bulunamadı.
              </p>
            ) : (
              <div className="divide-y divide-border/70 border-t border-border">
                {filteredFindings.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFinding(f)}
                    className="group flex w-full items-start justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[var(--elevated)]/60 cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={f.severity} />
                        <Badge variant="outline">{CATEGORY_LABELS[f.category]}</Badge>
                        {f.persona && (
                          <Badge variant="secondary">
                            {PERSONA_LABELS[f.persona] ?? f.persona}
                          </Badge>
                        )}
                        <span className="text-sm font-medium text-foreground group-hover:text-accent">
                          {f.title}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs text-muted-foreground">{f.description}</p>
                      {f.pageUrl && (
                        <p className="truncate font-mono text-[11px] text-muted-foreground/80">
                          {f.pageUrl}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2 pt-0.5 text-xs text-muted-foreground">
                      {f.evidence && f.evidence.length > 0 && (
                        <span className="hidden font-mono text-[11px] sm:inline">
                          {f.evidence.length} kanıt
                        </span>
                      )}
                      <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Sekme 2: Sanal Kullanıcı Profilleri */}
      {tab === 'personas' && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(scan.personaRuns ?? []).length === 0 ? (
            <Card className="md:col-span-2 lg:col-span-3">
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                Bu taramada sanal kullanıcı çalıştırması kaydı bulunmuyor.
              </CardContent>
            </Card>
          ) : (
            scan.personaRuns.map((run) => {
              const pFindings = scan.findings.filter((f) => f.persona === run.persona);
              return (
                <Card key={run.id} className="justify-between">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-sm">
                        {PERSONA_LABELS[run.persona] ?? run.persona}
                      </CardTitle>
                      <StatusBadge status={run.status} />
                    </div>
                    <CardDescription className="font-mono text-xs">
                      {run.steps} adım · {run.findingsCount} bulgu
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {pFindings.length === 0 ? (
                      <p className="text-xs text-emerald-400">
                        Bu profilde hata tespit edilmedi.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {pFindings.map((f) => (
                          <li key={f.id}>
                            <button
                              type="button"
                              onClick={() => setSelectedFinding(f)}
                              className="flex w-full items-center gap-2 rounded-md border border-border/70 bg-[var(--background)] px-2.5 py-1.5 text-left text-xs transition-colors hover:border-primary/50 cursor-pointer"
                            >
                              <SeverityBadge severity={f.severity} />
                              <span className="truncate text-foreground">{f.title}</span>
                            </button>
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

      {/* Sekme 3: Taranan Sayfalar */}
      {tab === 'pages' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Taranan Sayfalar ({scan.pages.length})</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-y border-border bg-[var(--elevated)]/60 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Durum</th>
                  <th className="px-4 py-2.5 font-medium">URL</th>
                  <th className="px-4 py-2.5 font-medium">Başlık</th>
                  <th className="px-4 py-2.5 font-medium text-right">Yükleme</th>
                  <th className="px-5 py-2.5 font-medium text-right">Derinlik</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {scan.pages.map((p) => (
                  <tr key={p.id} className="hover:bg-[var(--elevated)]/40">
                    <td className="px-5 py-2.5">
                      <HttpBadge code={p.statusCode} error={p.error} />
                    </td>
                    <td className="max-w-xs truncate px-4 py-2.5 font-mono text-xs text-foreground" title={p.url}>
                      {p.url}
                    </td>
                    <td className="max-w-xs truncate px-4 py-2.5 text-xs text-muted-foreground">
                      {p.title ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-muted-foreground tabular-nums">
                      {p.loadTimeMs !== null ? `${p.loadTimeMs} ms` : '—'}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono text-xs text-muted-foreground tabular-nums">
                      {p.depth}
                    </td>
                  </tr>
                ))}
                {scan.pages.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-muted-foreground">
                      Henüz sayfa kaydı yok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Sağdan açılan Bulgu & Kanıt Detay Paneli */}
      <FindingDrawer
        finding={selectedFinding}
        scanId={scan.id}
        isDemo={isDemo}
        categoryLabels={CATEGORY_LABELS}
        personaLabels={PERSONA_LABELS}
        onClose={() => setSelectedFinding(null)}
      />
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
