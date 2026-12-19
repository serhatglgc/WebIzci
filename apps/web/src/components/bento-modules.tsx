'use client';

import * as React from 'react';

const PERSONA_AVATARS = [
  { id: 'novice', label: 'Acemi', color: '#38BDF8' },
  { id: 'impatient', label: 'Sabırsız', color: '#FBBF24' },
  { id: 'careless', label: 'Dikkatsiz', color: '#F87171' },
  { id: 'mobile', label: 'Mobil', color: '#34D399' },
  { id: 'keyboard', label: 'Klavye', color: '#6366F1' },
  { id: 'slow_network', label: '3G Ağ', color: '#A78BFA' },
];

export function BentoModules() {
  return (
    <section aria-labelledby="moduller-baslik" className="py-10 sm:py-16">
      <div className="mb-10 max-w-2xl space-y-2.5">
        <span className="font-mono text-xs font-medium uppercase tracking-widest text-accent">
          Denetim Mimarisi
        </span>
        <h2
          id="moduller-baslik"
          className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl"
        >
          Yedi katmanlı otonom kalite analizi
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Her denetim; teknik altyapıdan görsel düzene, 6 sanal kullanıcı davranışından adaptif
          önceliklendirmeye kadar uçtan uca kanıt üretir.
        </p>
      </div>

      {/* Asimetrik 12 sütunlu Bento Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 1. Kırık Bağlantı Analizi (5 sütun) */}
        <article className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-[var(--surface)] p-6 transition-all duration-200 hover:border-foreground/20 lg:col-span-5">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] text-accent">01 / BAĞLANTI AĞI</span>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              Kırık Bağlantı Analizi
            </h3>
            <p className="text-sm text-muted-foreground">
              4xx/5xx hataları, yönlendirme zincirleri, döngüler ve uzantı–MIME uyuşmazlıkları.
            </p>
          </div>

          <div className="mt-6 rounded-lg border border-border/80 bg-[var(--background)] p-4">
            <svg viewBox="0 0 320 116" className="h-28 w-full" aria-hidden="true">
              <path d="M40 58 L130 26 L230 26" stroke="#34D399" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />
              <path d="M40 58 L130 90 L230 90" stroke="#6366F1" strokeOpacity="0.5" strokeWidth="1.4" fill="none" />
              <path
                d="M130 26 L210 62"
                stroke="#F87171"
                strokeOpacity="0.75"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                fill="none"
              />
              <path
                d="M235 62 L280 62"
                stroke="#F87171"
                strokeOpacity="0.4"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                fill="none"
              />
              <path d="M218 55 L228 69 M228 55 L218 69" stroke="#F87171" strokeWidth="1.8" strokeLinecap="round" />

              <circle cx="40" cy="58" r="14" fill="#171A23" stroke="#6366F1" strokeWidth="1.4" />
              <text x="40" y="61" textAnchor="middle" fill="#F5F7FA" fontSize="9" fontFamily="monospace">
                /
              </text>

              <circle cx="130" cy="26" r="12" fill="#171A23" stroke="#34D399" strokeWidth="1.2" />
              <text x="130" y="29" textAnchor="middle" fill="#34D399" fontSize="8" fontFamily="monospace">
                200
              </text>

              <circle cx="130" cy="90" r="12" fill="#171A23" stroke="#38BDF8" strokeWidth="1.2" />
              <text x="130" y="93" textAnchor="middle" fill="#38BDF8" fontSize="8" fontFamily="monospace">
                301
              </text>

              <circle cx="230" cy="26" r="12" fill="#171A23" stroke="#34D399" strokeWidth="1.2" />
              <text x="230" y="29" textAnchor="middle" fill="#34D399" fontSize="8" fontFamily="monospace">
                200
              </text>

              <circle cx="230" cy="90" r="12" fill="#171A23" stroke="#34D399" strokeWidth="1.2" />
              <text x="230" y="93" textAnchor="middle" fill="#34D399" fontSize="8" fontFamily="monospace">
                200
              </text>

              <circle cx="282" cy="62" r="14" fill="#2A1215" stroke="#F87171" strokeWidth="1.4" className="animate-pulse-soft" />
              <text x="282" y="65" textAnchor="middle" fill="#F87171" fontSize="8.5" fontFamily="monospace">
                404
              </text>

              <circle r="2.5" fill="#38BDF8">
                <animateMotion dur="3.6s" repeatCount="indefinite" path="M40,58 L130,26 L230,26" />
              </circle>
            </svg>
          </div>
        </article>

        {/* 2. Görsel ve Tasarım Analizi (7 sütun) */}
        <article className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-[var(--surface)] p-6 transition-all duration-200 hover:border-foreground/20 lg:col-span-7">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] text-accent">02 / GÖRSEL &amp; DOM ANALİZİ</span>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              Görsel ve Tasarım Analizi
            </h3>
            <p className="text-sm text-muted-foreground">
              Bounding-box geometri kontrolü ile üst üste binen bileşenleri, yatay taşmaları ve
              ekran dışı öğeleri kırmızı çerçeveyle işaretler.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 rounded-lg border border-border/80 bg-[var(--background)] p-4 sm:grid-cols-[1.4fr_1fr]">
            <div className="relative h-28 overflow-hidden rounded-md border border-border/70 bg-[var(--surface)] p-3">
              <div className="mb-2 h-2 w-24 rounded bg-muted-foreground/25" />
              <div className="relative mt-3 h-14">
                <div className="absolute left-2 top-0 flex h-9 w-28 items-center justify-center rounded-md border border-primary/50 bg-primary/15 font-mono text-[10px] text-foreground transition-transform duration-300 group-hover:-translate-x-1">
                  Sepete Ekle
                </div>
                <div className="absolute left-16 top-3 flex h-9 w-24 items-center justify-center rounded-md border border-dashed border-rose-400 bg-rose-500/15 font-mono text-[10px] text-rose-400 transition-transform duration-300 group-hover:translate-x-1">
                  Favori
                </div>
                <span className="absolute right-2 top-1 rounded bg-rose-500/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-white">
                  Örtüşme %48
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-2 font-mono text-[11px]">
              <div className="rounded-md border border-border/70 bg-[var(--surface)] px-3 py-2">
                <span className="block text-[10px] text-muted-foreground">Seçici</span>
                <span className="text-foreground">#btn-sepet ∩ #btn-fav</span>
              </div>
              <div className="rounded-md border border-rose-500/30 bg-rose-500/8 px-3 py-2">
                <span className="block text-[10px] text-rose-400">Durum</span>
                <span className="text-rose-400">İşaretli kanıt PNG kaydedildi</span>
              </div>
            </div>
          </div>
        </article>

        {/* 3. Sanal Kullanıcı Profilleri (7 sütun) */}
        <article className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-[var(--surface)] p-6 transition-all duration-200 hover:border-foreground/20 lg:col-span-7">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] text-accent">03 / PARALEL SİMÜLASYON</span>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              Altı Sanal Kullanıcı Profili
            </h3>
            <p className="text-sm text-muted-foreground">
              Her profil ayrı tarayıcı oturumunda gerçek kullanıcı davranışlarını simüle eder;
              yıkıcı işlemler güvenlik kısıtıyla engellenir.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1.15fr]">
            <div className="grid grid-cols-3 gap-2">
              {PERSONA_AVATARS.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col items-center gap-1.5 rounded-lg border border-border/80 bg-[var(--background)] px-2 py-2.5 text-center transition-colors duration-150 hover:border-foreground/25"
                >
                  <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
                    <rect
                      x="1"
                      y="1"
                      width="30"
                      height="30"
                      rx="8"
                      fill="#171A23"
                      stroke={p.color}
                      strokeOpacity="0.6"
                      strokeWidth="1.2"
                    />
                    <circle cx="16" cy="12" r="4" fill={p.color} fillOpacity="0.85" />
                    <path
                      d="M9 24.5C10.5 20.5 13 19 16 19C19 19 21.5 20.5 23 24.5"
                      stroke={p.color}
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </svg>
                  <span className="text-[11px] font-medium text-foreground">{p.label}</span>
                </div>
              ))}
            </div>

            <div className="relative h-36 overflow-hidden rounded-lg border border-border/80 bg-[var(--background)] p-3">
              <div className="flex gap-2">
                <div className="h-6 flex-1 rounded border border-border/70 bg-[var(--surface)]" />
                <div className="h-6 w-16 rounded border border-primary/40 bg-primary/15" />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="h-14 rounded border border-border/60 bg-[var(--surface)]" />
                <div className="h-14 rounded border border-border/60 bg-[var(--surface)]" />
              </div>

              <div className="animate-cursor-a pointer-events-none absolute left-6 top-8 flex items-center gap-1">
                <svg viewBox="0 0 16 16" className="size-3.5 text-sky-400" fill="currentColor" aria-hidden="true">
                  <path d="M2 1.5L13.5 7.5L8.2 9.1L6.5 14.5L2 1.5Z" />
                </svg>
                <span className="rounded bg-sky-500/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-950">
                  Acemi
                </span>
              </div>

              <div className="animate-cursor-b pointer-events-none absolute right-8 bottom-8 flex items-center gap-1">
                <svg viewBox="0 0 16 16" className="size-3.5 text-rose-400" fill="currentColor" aria-hidden="true">
                  <path d="M2 1.5L13.5 7.5L8.2 9.1L6.5 14.5L2 1.5Z" />
                </svg>
                <span className="rounded bg-rose-500/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-white">
                  Dikkatsiz
                </span>
              </div>
            </div>
          </div>
        </article>

        {/* 4. Mobil Uyumluluk (5 sütun) */}
        <article className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-[var(--surface)] p-6 transition-all duration-200 hover:border-foreground/20 lg:col-span-5">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] text-accent">04 / DUYARLI TASARIM</span>
            <h3 className="text-lg font-semibold tracking-tight text-foreground">
              Mobil Uyumluluk &amp; WCAG
            </h3>
            <p className="text-sm text-muted-foreground">
              390px, 768px ve 1440px kırılım testleri, 44×44 px dokunma hedefleri ve axe-core AA.
            </p>
          </div>

          <div className="mt-6 flex items-end justify-center gap-3 rounded-lg border border-border/80 bg-[var(--background)] px-4 pt-5 pb-4">
            <div className="h-24 flex-1 rounded-md border border-border bg-[var(--surface)] p-2 transition-transform duration-300 group-hover:-translate-y-0.5">
              <div className="mb-1.5 flex items-center justify-between font-mono text-[9px] text-muted-foreground">
                <span>Masaüstü</span>
                <span>1440px</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <div className="h-12 rounded bg-muted" />
                <div className="h-12 rounded bg-muted" />
                <div className="h-12 rounded bg-muted" />
              </div>
            </div>
            <div className="h-28 w-20 shrink-0 rounded-lg border border-accent/60 bg-[var(--surface)] p-2 shadow-lg shadow-accent/10 transition-transform duration-300 group-hover:-translate-y-1">
              <div className="mx-auto mb-1.5 h-1 w-6 rounded-full bg-border" />
              <div className="space-y-1.5">
                <div className="h-5 rounded bg-muted" />
                <div className="flex h-7 items-center justify-center rounded border border-dashed border-emerald-400/70 bg-emerald-500/10 font-mono text-[8px] text-emerald-400">
                  44×44
                </div>
              </div>
              <div className="mt-1 text-center font-mono text-[8px] text-accent">390px</div>
            </div>
          </div>
        </article>

        {/* 5. Performans ve SEO (4 sütun) */}
        <article className="group flex flex-col justify-between rounded-xl border border-border bg-[var(--surface)] p-6 transition-all duration-200 hover:border-foreground/20 lg:col-span-4">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] text-accent">05 / LIGHTHOUSE &amp; SEO</span>
            <h3 className="text-base font-semibold tracking-tight text-foreground">
              Performans ve SEO
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Core Web Vitals (LCP, CLS, TBT), meta etiketler, canonical, robots.txt ve sitemap.
            </p>
          </div>

          <div className="mt-5 flex items-end justify-between gap-4 rounded-lg border border-border/80 bg-[var(--background)] p-4">
            <div className="space-y-1">
              <span className="font-mono text-[10px] text-muted-foreground">LCP</span>
              <div className="font-mono text-xl font-semibold text-emerald-400">1.4s</div>
              <span className="font-mono text-[10px] text-muted-foreground">CLS 0.02</span>
            </div>
            <div className="flex h-16 items-end gap-1.5">
              {[42, 65, 54, 78, 88, 94].map((h, i) => (
                <div
                  key={i}
                  className="w-3 rounded-t bg-gradient-to-t from-primary/60 to-accent transition-all duration-300 group-hover:opacity-100"
                  style={{ height: `${h}%`, opacity: 0.55 + i * 0.08 }}
                />
              ))}
            </div>
          </div>
        </article>

        {/* 6. Adaptif Hata Keşif Motoru (4 sütun) */}
        <article className="group flex flex-col justify-between rounded-xl border border-border bg-[var(--surface)] p-6 transition-all duration-200 hover:border-foreground/20 lg:col-span-4">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] text-accent">06 / PB-ABD MOTORU</span>
            <h3 className="text-base font-semibold tracking-tight text-foreground">
              Adaptif Hata Keşfi
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Riskli sayfaları dinamik önceliklendirir, yeni senaryolar üretir ve farklı profille
              doğrular.
            </p>
          </div>

          <div className="mt-5 rounded-lg border border-border/80 bg-[var(--background)] p-3.5">
            <svg viewBox="0 0 220 72" className="h-16 w-full" aria-hidden="true">
              <line x1="110" y1="16" x2="45" y2="54" stroke="#6366F1" strokeWidth="1.3" strokeOpacity="0.7" />
              <line x1="110" y1="16" x2="110" y2="54" stroke="#38BDF8" strokeWidth="1.2" strokeOpacity="0.5" />
              <line x1="110" y1="16" x2="175" y2="54" stroke="#98A2B3" strokeWidth="1" strokeOpacity="0.35" />

              <rect x="74" y="4" width="72" height="18" rx="4" fill="#171A23" stroke="#6366F1" strokeWidth="1.2" />
              <text x="110" y="16" textAnchor="middle" fill="#F5F7FA" fontSize="8" fontFamily="monospace">
                Öncelik P(a)
              </text>

              <rect x="18" y="46" width="54" height="18" rx="4" fill="#2A1215" stroke="#F87171" strokeWidth="1.2" />
              <text x="45" y="58" textAnchor="middle" fill="#F87171" fontSize="8" fontFamily="monospace">
                0.84 Yüksek
              </text>

              <rect x="84" y="46" width="52" height="18" rx="4" fill="#171A23" stroke="#38BDF8" strokeWidth="1" />
              <text x="110" y="58" textAnchor="middle" fill="#38BDF8" fontSize="8" fontFamily="monospace">
                0.58 Orta
              </text>

              <rect x="148" y="46" width="54" height="18" rx="4" fill="#171A23" stroke="#252936" strokeWidth="1" />
              <text x="175" y="58" textAnchor="middle" fill="#98A2B3" fontSize="8" fontFamily="monospace">
                0.31 Düşük
              </text>
            </svg>
            <div className="mt-1.5 text-center font-mono text-[10px] text-muted-foreground">
              0.35H + 0.20P + 0.25Ö + 0.20K
            </div>
          </div>
        </article>

        {/* 7. Raporlama (4 sütun) */}
        <article className="group flex flex-col justify-between rounded-xl border border-border bg-[var(--surface)] p-6 transition-all duration-200 hover:border-foreground/20 lg:col-span-4">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] text-accent">07 / KANIT &amp; PDF</span>
            <h3 className="text-base font-semibold tracking-tight text-foreground">
              Raporlama ve Sürüm Farkı
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              0–100 kalite puanı, maskelenmiş kanıtlar, önceki tarama karşılaştırması ve A4 PDF.
            </p>
          </div>

          <div className="mt-5 rounded-lg border border-border/80 bg-[var(--background)] p-3.5 transition-transform duration-300 group-hover:-translate-y-0.5">
            <div className="flex items-center justify-between border-b border-border/70 pb-2">
              <span className="font-mono text-[10px] text-foreground">webizci-rapor.pdf</span>
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-400">
                93/100
              </span>
            </div>
            <div className="mt-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-rose-400">Kritik · 1</span>
                <span className="text-amber-400">Orta · 3</span>
                <span className="text-emerald-400">Giderilen · 2</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-primary to-emerald-400" />
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
