'use client';

import { useEffect } from 'react';
import { ExternalLink, FileCode2, Layers, X } from 'lucide-react';
import type { FindingCategory, FindingSummary } from '@webizci/shared';
import { SeverityBadge } from '@/components/badges';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';

interface FindingDrawerProps {
  finding: FindingSummary | null;
  scanId: string;
  isDemo: boolean;
  categoryLabels: Record<FindingCategory, string>;
  personaLabels: Record<string, string>;
  onClose: () => void;
}

export function FindingDrawer({
  finding,
  scanId,
  isDemo,
  categoryLabels,
  personaLabels,
  onClose,
}: FindingDrawerProps) {
  useEffect(() => {
    if (!finding) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [finding, onClose]);

  if (!finding) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Bulgu detayı"
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
      />

      <aside className="animate-drawer-in relative z-10 flex h-full w-full max-w-xl flex-col border-l border-border bg-[var(--surface)] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <SeverityBadge severity={finding.severity} />
              <Badge variant="outline">{categoryLabels[finding.category]}</Badge>
              {finding.persona && (
                <Badge variant="secondary">
                  {personaLabels[finding.persona] ?? finding.persona}
                </Badge>
              )}
            </div>
            <h2 className="text-base font-semibold leading-snug text-foreground">
              {finding.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Detay panelini kapat"
            className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-[var(--elevated)] text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <section className="space-y-1.5">
            <h3 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              Tespit Özeti
            </h3>
            <p className="text-sm leading-relaxed text-foreground/90 break-words">
              {finding.description}
            </p>
          </section>

          {(finding.pageUrl || finding.selector) && (
            <section className="space-y-2 rounded-lg border border-border bg-[var(--background)] p-3.5">
              {finding.pageUrl && (
                <div className="space-y-0.5">
                  <span className="font-mono text-[10px] uppercase text-muted-foreground">
                    Etkilenen Sayfa
                  </span>
                  <a
                    href={finding.pageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 font-mono text-xs text-accent hover:underline break-all"
                  >
                    <span>{finding.pageUrl}</span>
                    <ExternalLink className="size-3 shrink-0" />
                  </a>
                </div>
              )}
              {finding.selector && (
                <div className="space-y-0.5 border-t border-border/70 pt-2">
                  <span className="flex items-center gap-1 font-mono text-[10px] uppercase text-muted-foreground">
                    <FileCode2 className="size-3" /> CSS Seçici
                  </span>
                  <code className="block font-mono text-xs text-foreground break-all">
                    {finding.selector}
                  </code>
                </div>
              )}
            </section>
          )}

          {finding.recommendation && (
            <section className="space-y-1.5 rounded-lg border border-primary/30 bg-primary/8 p-4">
              <h3 className="font-mono text-[11px] uppercase tracking-wider text-primary">
                Önerilen Çözüm
              </h3>
              <p className="text-sm leading-relaxed text-foreground break-words">
                {finding.recommendation}
              </p>
            </section>
          )}

          <section className="space-y-3">
            <h3 className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              <Layers className="size-3.5" /> Teknik Kanıtlar ({finding.evidence?.length ?? 0})
            </h3>

            {!finding.evidence || finding.evidence.length === 0 ? (
              <p className="text-xs text-muted-foreground">Bu bulgu için ek kanıt kaydı yok.</p>
            ) : (
              <div className="space-y-3">
                {finding.evidence.map((ev) => (
                  <div
                    key={ev.id}
                    className="space-y-2 rounded-lg border border-border bg-[var(--background)] p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {ev.type}
                      </Badge>
                      {ev.type === 'TRACE' && ev.hasFile && !isDemo && (
                        <a
                          href={api.evidenceUrl(scanId, ev.id)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                        >
                          Eylem izini aç <ExternalLink className="size-3" />
                        </a>
                      )}
                    </div>

                    {ev.type === 'SCREENSHOT' && ev.hasFile && !isDemo && (
                      <a
                        href={api.evidenceUrl(scanId, ev.id)}
                        target="_blank"
                        rel="noreferrer"
                        className="block overflow-hidden rounded-md border border-border"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={api.evidenceUrl(scanId, ev.id)}
                          alt="Hata ekran görüntüsü kanıtı"
                          className="max-h-72 w-full object-contain bg-black/20"
                        />
                      </a>
                    )}

                    {ev.data && (
                      <pre className="max-h-56 overflow-auto rounded-md border border-border/70 bg-[var(--surface)] p-3 font-mono text-[11px] leading-relaxed text-foreground/90">
                        {JSON.stringify(ev.data, null, 2)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
