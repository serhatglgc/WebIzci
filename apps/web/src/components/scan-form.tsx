'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Globe, Loader2, SlidersHorizontal, X } from 'lucide-react';
import { SCAN_LIMITS } from '@webizci/shared';
import { useToast } from '@/components/toast';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';

const SAMPLE_SITES = [
  { label: 'example.com', url: 'https://example.com' },
  { label: 'books.toscrape.com', url: 'https://books.toscrape.com' },
];

export function ScanForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [url, setUrl] = useState('');
  const [maxPages, setMaxPages] = useState<number>(SCAN_LIMITS.maxPages.default);
  const [maxDepth, setMaxDepth] = useState<number>(SCAN_LIMITS.maxDepth.default);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!popoverOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopoverOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [popoverOpen]);

  function normalizeTarget(raw: string): string | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(candidate);
      if (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost') return null;
      return parsed.toString();
    } catch {
      return null;
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const target = normalizeTarget(url);
    if (!target) {
      setError('Geçerli bir web adresi girin (ör. https://siteniz.com).');
      return;
    }

    setLoading(true);
    try {
      const scan = await api.createScan({ url: target, maxPages, maxDepth });
      toast('Denetim başlatıldı, analiz ekranına yönlendiriliyor.', 'success');
      router.push(`/scans/${scan.id}`);
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Denetim başlatılamadı.';
      const friendly = raw.includes('fetch')
        ? 'API servisine ulaşılamadı. Arka uç servisini başlatın veya üst menüden Örnek Raporu inceleyin.'
        : raw;
      setError(friendly);
      toast(friendly, 'error');
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      {/* Ana URL Komut Çubuğu */}
      <div className="group relative rounded-xl border border-border bg-[var(--surface)] p-1.5 shadow-lg shadow-black/20 transition-all duration-200 focus-within:border-primary/70 focus-within:shadow-[0_0_0_3px_rgba(99,102,241,0.16),0_12px_32px_rgba(0,0,0,0.28)]">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex flex-1 items-center">
            <Globe
              aria-hidden="true"
              className="pointer-events-none absolute left-3 size-4 text-muted-foreground transition-colors group-focus-within:text-accent"
            />
            <input
              type="url"
              inputMode="url"
              autoComplete="url"
              placeholder="https://siteniz.com"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (error) setError(null);
              }}
              aria-label="Denetlenecek web sitesi adresi"
              aria-invalid={Boolean(error)}
              className="h-11 w-full bg-transparent pl-9 pr-3 font-mono text-sm text-foreground outline-none placeholder:font-sans placeholder:text-muted-foreground/70"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !url.trim()}
            className="group/btn inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/30 transition-all duration-150 hover:bg-primary/90 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Başlatılıyor
              </>
            ) : (
              <>
                Denetimi Başlat
                <ArrowRight className="size-4 transition-transform duration-150 group-hover/btn:translate-x-0.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Alt Seçenekler + Popover */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setPopoverOpen((v) => !v)}
            aria-expanded={popoverOpen}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
              popoverOpen
                ? 'border-primary/60 bg-primary/10 text-foreground'
                : 'border-border bg-[var(--surface)] text-muted-foreground hover:border-foreground/20 hover:text-foreground'
            }`}
          >
            <SlidersHorizontal className="size-3.5" />
            Tarama ayarları
            <span className="font-mono text-[11px] text-accent">
              {maxPages} sayfa · D{maxDepth}
            </span>
          </button>

          {popoverOpen && (
            <div
              role="dialog"
              aria-label="Gelişmiş tarama ayarları"
              className="animate-fade-up absolute left-0 top-9 z-30 w-72 rounded-xl border border-border bg-[var(--elevated)] p-4 shadow-2xl shadow-black/40 sm:w-80"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">Tarama Sınırları</span>
                <button
                  type="button"
                  onClick={() => setPopoverOpen(false)}
                  aria-label="Ayarları kapat"
                  className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </div>

              <div className="space-y-3.5">
                <label className="block space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Sayfa limiti</span>
                    <span className="font-mono text-foreground">{maxPages} sayfa</span>
                  </div>
                  <Input
                    type="number"
                    min={SCAN_LIMITS.maxPages.min}
                    max={SCAN_LIMITS.maxPages.max}
                    value={maxPages}
                    onChange={(e) =>
                      setMaxPages(
                        Math.max(
                          SCAN_LIMITS.maxPages.min,
                          Math.min(SCAN_LIMITS.maxPages.max, Number(e.target.value) || 1),
                        ),
                      )
                    }
                    className="h-8 font-mono text-xs"
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Tarama derinliği</span>
                    <span className="font-mono text-foreground">Seviye {maxDepth}</span>
                  </div>
                  <Input
                    type="number"
                    min={SCAN_LIMITS.maxDepth.min}
                    max={SCAN_LIMITS.maxDepth.max}
                    value={maxDepth}
                    onChange={(e) =>
                      setMaxDepth(
                        Math.max(
                          SCAN_LIMITS.maxDepth.min,
                          Math.min(SCAN_LIMITS.maxDepth.max, Number(e.target.value) || 0),
                        ),
                      )
                    }
                    className="h-8 font-mono text-xs"
                  />
                </label>

                <div className="flex gap-1.5 border-t border-border pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMaxPages(5);
                      setMaxDepth(1);
                    }}
                    className="flex-1 rounded-md border border-border bg-[var(--surface)] px-2 py-1 text-[11px] font-medium text-muted-foreground hover:border-primary/50 hover:text-foreground cursor-pointer"
                  >
                    Hızlı (5 sayfa)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMaxPages(30);
                      setMaxDepth(3);
                    }}
                    className="flex-1 rounded-md border border-border bg-[var(--surface)] px-2 py-1 text-[11px] font-medium text-muted-foreground hover:border-primary/50 hover:text-foreground cursor-pointer"
                  >
                    Standart (30)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span>Örnek site ile dene:</span>
          {SAMPLE_SITES.map((s) => (
            <button
              key={s.url}
              type="button"
              onClick={() => {
                setUrl(s.url);
                setError(null);
              }}
              className="rounded-md border border-border/80 bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-accent/50 hover:text-accent cursor-pointer"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-400 light:text-rose-600">
          {error}
        </p>
      )}
    </form>
  );
}
