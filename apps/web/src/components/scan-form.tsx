'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Globe, Loader2, Search, SlidersHorizontal } from 'lucide-react';
import { SCAN_LIMITS } from '@webizci/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';

const QUICK_EXAMPLES = ['https://books.toscrape.com', 'https://example.com'];

export function ScanForm() {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [maxPages, setMaxPages] = useState<number>(SCAN_LIMITS.maxPages.default);
  const [maxDepth, setMaxDepth] = useState<number>(SCAN_LIMITS.maxDepth.default);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const target = /^https?:\/\//i.test(url) ? url : `https://${url}`;
      const scan = await api.createScan({ url: target, maxPages, maxDepth });
      router.push(`/scans/${scan.id}`);
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Bir hata oluştu';
      setError(
        raw.includes('fetch')
          ? 'API sunucusuna ulaşılamadı. Docker + API servisinin çalıştığını doğrulayın veya üst menüden Örnek Raporu inceleyin.'
          : raw,
      );
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Globe className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            inputMode="url"
            required
            placeholder="https://ornek-site.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="h-12 rounded-xl bg-white pl-10 text-base shadow-sm"
            aria-label="Web sitesi adresi"
          />
        </div>
        <Button
          type="submit"
          size="lg"
          className="h-12 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-6 text-base font-semibold shadow-md shadow-indigo-500/20 hover:from-indigo-700 hover:to-blue-700"
          disabled={loading || !url}
        >
          {loading ? <Loader2 className="animate-spin" /> : <Search />}
          Denetimi Başlat
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-1.5">
          <span>Hızlı örnek:</span>
          {QUICK_EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setUrl(ex)}
              className="rounded-full border bg-white px-2.5 py-0.5 font-mono text-[11px] text-slate-600 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              {ex.replace(/^https?:\/\//, '')}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-indigo-700"
        >
          <SlidersHorizontal className="size-3.5" />
          Tarama ayarları ({maxPages} sayfa · derinlik {maxDepth})
        </button>
      </div>

      {showAdvanced && (
        <div className="grid gap-4 rounded-xl border bg-slate-50/80 p-4 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-medium text-slate-700">
            <span>Maksimum sayfa sayısı ({SCAN_LIMITS.maxPages.min}–{SCAN_LIMITS.maxPages.max})</span>
            <Input
              type="number"
              min={SCAN_LIMITS.maxPages.min}
              max={SCAN_LIMITS.maxPages.max}
              value={maxPages}
              onChange={(e) => setMaxPages(Number(e.target.value))}
              className="h-9 bg-white"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-700">
            <span>Maksimum gezinme derinliği ({SCAN_LIMITS.maxDepth.min}–{SCAN_LIMITS.maxDepth.max})</span>
            <Input
              type="number"
              min={SCAN_LIMITS.maxDepth.min}
              max={SCAN_LIMITS.maxDepth.max}
              value={maxDepth}
              onChange={(e) => setMaxDepth(Number(e.target.value))}
              className="h-9 bg-white"
            />
          </label>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
    </form>
  );
}
