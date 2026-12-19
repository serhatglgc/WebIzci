'use client';

import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Keyboard, MousePointer2, Smartphone, Wifi, Zap } from 'lucide-react';

type PersonaKey = 'novice' | 'impatient' | 'careless' | 'mobile' | 'keyboard' | 'slow_network';

interface PersonaDemoSpec {
  id: PersonaKey;
  name: string;
  behavior: string;
  accent: string;
  tag: string;
  simStatus: string;
  findingType: 'warn' | 'err' | 'ok';
  findingText: string;
  viewportLabel: string;
}

const PERSONAS: PersonaDemoSpec[] = [
  {
    id: 'novice',
    name: 'Acemi',
    behavior: 'Yönlendirmeleri anlamaya çalışır, alternatif bağlantıları keşfeder.',
    accent: '#38BDF8',
    tag: 'Keşif',
    simStatus: 'Menü hiyerarşisi ve alt bağlantılar taranıyor…',
    findingType: 'warn',
    findingText: 'Belirsiz menü etiketi — 3 kez geri dönüş yapıldı',
    viewportLabel: '1366×768 · Masaüstü',
  },
  {
    id: 'impatient',
    name: 'Sabırsız',
    behavior: 'Yavaş açılan sayfalardan ayrılır, düğmelere çift tıklar.',
    accent: '#FBBF24',
    tag: 'Hız',
    simStatus: 'Sepete Ekle düğmesine 2× hızlı tıklama uygulanıyor…',
    findingType: 'err',
    findingText: 'Çift tıklamada mükerrer API isteği (HTTP 409)',
    viewportLabel: '1440×900 · 50ms bekleme',
  },
  {
    id: 'careless',
    name: 'Dikkatsiz',
    behavior: 'Yanlış alanlara tıklar, formlara boş veya hatalı veri girer.',
    accent: '#F87171',
    tag: 'Form',
    simStatus: 'E-posta alanına "gecersiz-veri" yazıp gönderiyor…',
    findingType: 'err',
    findingText: 'Yakalanmamış JS istisnası + /api/submit HTTP 500',
    viewportLabel: '1440×900 · Form Stresi',
  },
  {
    id: 'mobile',
    name: 'Mobil',
    behavior: 'Küçük dokunmatik ekranlarda kaydırarak ve dokunarak gezinir.',
    accent: '#34D399',
    tag: '390px',
    simStatus: '390×844 dokunmatik görünümde taşma ve hedef alanı ölçülüyor…',
    findingType: 'warn',
    findingText: 'Küçük dokunma hedefi (18×18 px) + yatay taşma',
    viewportLabel: '390×844 · Dokunmatik',
  },
  {
    id: 'keyboard',
    name: 'Klavye',
    behavior: 'Fare kullanmadan yalnızca Tab ve Enter tuşlarıyla gezinir.',
    accent: '#6366F1',
    tag: 'WCAG',
    simStatus: 'Tab sırası ve görünür odak çerçevesi (focus ring) izleniyor…',
    findingType: 'warn',
    findingText: '4 etkileşimli öğede görünür focus halkası eksik',
    viewportLabel: '1440×900 · Yalnızca Klavye',
  },
  {
    id: 'slow_network',
    name: 'Yavaş Bağlantı',
    behavior: 'Düşük internet hızında (3G) siteyi kullanır.',
    accent: '#A78BFA',
    tag: '3G',
    simStatus: '400 ms gecikme ve 500 kbps bant genişliği uygulanıyor…',
    findingType: 'warn',
    findingText: 'Yavaş LCP (3.2 sn) — yükleme göstergesi eksik',
    viewportLabel: '1280×800 · 3G Kısıtlı',
  },
];

export function PersonaSimulator() {
  const [activeId, setActiveId] = useState<PersonaKey>('novice');
  const active = PERSONAS.find((p) => p.id === activeId) ?? PERSONAS[0];

  return (
    <section
      aria-labelledby="sanal-kullanici-baslik"
      className="relative py-14 sm:py-20"
    >
      {/* Yumuşak arka plan radyal ışığı */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 mx-auto h-72 max-w-4xl -translate-y-1/2 rounded-full bg-primary/8 blur-3xl"
      />

      <div className="mb-8 max-w-2xl space-y-2">
        <span className="font-mono text-xs font-medium uppercase tracking-widest text-accent">
          Sanal Kullanıcı Simülasyonu
        </span>
        <h2
          id="sanal-kullanici-baslik"
          className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl"
        >
          Web sitenizi 6 farklı kullanıcı gözünden görün.
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Bir profil seçin ve o kullanıcının izole tarayıcı oturumunda sitenizle nasıl etkileşime
          girdiğini canlı önizlemede inceleyin.
        </p>
      </div>

      <div className="grid items-stretch gap-6 lg:grid-cols-12">
        {/* Sol: 6 Tıklanabilir Profil */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          {PERSONAS.map((p) => {
            const selected = p.id === activeId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveId(p.id)}
                aria-pressed={selected}
                className={`group flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-all duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                  selected
                    ? 'border-primary/60 bg-[var(--elevated)] shadow-md shadow-black/20'
                    : 'border-border/80 bg-[var(--surface)]/80 hover:border-foreground/20 hover:bg-[var(--surface)]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border font-mono text-[11px] font-semibold"
                    style={{
                      borderColor: selected ? p.accent : 'var(--border)',
                      backgroundColor: selected ? `${p.accent}1A` : 'var(--background)',
                      color: selected ? p.accent : 'var(--muted-foreground)',
                    }}
                  >
                    {p.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">{p.name}</span>
                      <span className="rounded border border-border bg-[var(--background)] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                        {p.tag}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {p.behavior}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Sağ: Seçilen profile göre değişen canlı tarayıcı simülasyonu */}
        <div className="flex min-w-0 flex-col justify-between rounded-xl border border-border bg-[var(--surface)] p-5 shadow-xl shadow-black/20 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <span
                className="size-2 rounded-full animate-pulse-soft"
                style={{ backgroundColor: active.accent }}
              />
              <span className="text-sm font-semibold text-foreground">
                {active.name} Profili Simülasyonu
              </span>
            </div>
            <span className="rounded-md border border-border bg-[var(--background)] px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
              {active.viewportLabel}
            </span>
          </div>

          {/* Dinamik Örnek Web Sayfası */}
          <div className="relative flex flex-1 items-center justify-center rounded-lg border border-border/80 bg-[var(--background)] p-4 sm:p-6">
            <div
              className={`relative overflow-hidden rounded-lg border border-border bg-[var(--surface)] p-4 transition-all duration-300 ${
                active.id === 'mobile' ? 'w-56' : 'w-full'
              }`}
            >
              {/* Örnek Site Üst Çubuğu */}
              <div className="mb-4 flex items-center justify-between border-b border-border/70 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="size-3.5 rounded bg-primary/40" />
                  <span className="h-2 w-14 rounded bg-foreground/25" />
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[10px] transition-all ${
                      active.id === 'keyboard'
                        ? 'ring-2 ring-primary ring-offset-2 ring-offset-[var(--surface)] text-foreground'
                        : 'text-muted-foreground'
                    }`}
                  >
                    Ürünler
                  </span>
                  {active.id !== 'mobile' && (
                    <span className="font-mono text-[10px] text-muted-foreground">İletişim</span>
                  )}
                </div>
              </div>

              {/* İçerik Alanı — Profile göre farklı etkileşimler */}
              {active.id === 'slow_network' ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-violet-400">
                    <Wifi className="size-3.5 animate-pulse" />
                    3G Ağ · 400 ms gecikme · Kaynaklar yükleniyor…
                  </div>
                  <div className="h-14 animate-pulse rounded-md bg-border/60" />
                  <div className="grid grid-cols-2 gap-2">
                    <div className="h-12 animate-pulse rounded-md bg-border/50" />
                    <div className="h-12 animate-pulse rounded-md bg-border/50" />
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="space-y-1.5">
                    <div className="h-2.5 w-2/3 rounded bg-foreground/25" />
                    <div className="h-2 w-1/2 rounded bg-muted-foreground/20" />
                  </div>

                  {/* Form & CTA Satırı */}
                  <div
                    className={`flex gap-2 ${active.id === 'mobile' ? 'flex-col' : 'items-center'}`}
                  >
                    <div
                      className={`flex h-9 flex-1 items-center rounded-md border px-2.5 font-mono text-xs transition-all ${
                        active.id === 'careless'
                          ? 'border-rose-400 bg-rose-500/10 text-rose-300'
                          : active.id === 'keyboard'
                            ? 'border-dashed border-amber-400/80 bg-amber-500/5 text-amber-300'
                            : 'border-border bg-[var(--background)] text-muted-foreground'
                      }`}
                    >
                      {active.id === 'careless'
                        ? 'gecersiz-eposta@@@'
                        : active.id === 'keyboard'
                          ? 'Tab #2 · focus ring eksik'
                          : 'ornek@siteniz.com'}
                    </div>

                    <div
                      className={`relative flex h-9 items-center justify-center rounded-md px-3.5 font-mono text-xs font-medium transition-all ${
                        active.id === 'impatient'
                          ? 'border border-amber-400 bg-amber-500/20 text-amber-300'
                          : active.id === 'mobile'
                            ? 'h-6 w-20 border border-dashed border-rose-400 bg-rose-500/15 text-[10px] text-rose-300'
                            : 'bg-primary/25 text-foreground border border-primary/50'
                      }`}
                    >
                      {active.id === 'impatient' ? '2× Tıklandı' : active.id === 'mobile' ? '18px' : 'Gönder'}
                      {active.id === 'impatient' && (
                        <Zap className="ml-1 size-3 text-amber-400 animate-pulse" />
                      )}
                    </div>
                  </div>

                  {/* İmleç / Klavye / Mobil Göstergesi */}
                  <div className="flex items-center justify-between pt-1 font-mono text-[10px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      {active.id === 'keyboard' ? (
                        <Keyboard className="size-3.5 text-primary" />
                      ) : active.id === 'mobile' ? (
                        <Smartphone className="size-3.5 text-emerald-400" />
                      ) : (
                        <MousePointer2 className="size-3.5 text-accent" />
                      )}
                      {active.simStatus}
                    </span>
                  </div>
                </div>
              )}

              {/* Acemi / Sabırsız hareketli imleç */}
              {(active.id === 'novice' || active.id === 'impatient' || active.id === 'careless') && (
                <div
                  className="animate-cursor-a pointer-events-none absolute left-10 top-10 flex items-center gap-1"
                  aria-hidden="true"
                >
                  <svg viewBox="0 0 16 16" className="size-3.5" fill={active.accent}>
                    <path d="M2 1.5L13.5 7.5L8.2 9.1L6.5 14.5L2 1.5Z" />
                  </svg>
                  <span
                    className="rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-950"
                    style={{ backgroundColor: active.accent }}
                  >
                    {active.name}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Alt Bulgu Şeridi */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-[var(--background)] px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              {active.findingType === 'ok' ? (
                <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle
                  className={`size-4 shrink-0 ${
                    active.findingType === 'err' ? 'text-rose-400' : 'text-amber-400'
                  }`}
                />
              )}
              <span className="font-medium text-foreground">{active.findingText}</span>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Örnek simülasyon
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
