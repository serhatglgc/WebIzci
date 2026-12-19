'use client';

import { useState } from 'react';
import { FileCheck2, Globe, Radar } from 'lucide-react';

const STEPS = [
  {
    num: '01',
    icon: Globe,
    title: 'URL Girişi ve Kapsam Keşfi',
    desc: 'Alan adı izni, robots.txt kuralları ve sayfa/derinlik sınırları doğrulanır; site haritası gerçek Chromium ile çıkarılır.',
    detail: 'Aynı origin sınırı · URL tekilleştirme · Hız sınırlama',
  },
  {
    num: '02',
    icon: Radar,
    title: 'Paralel Analiz ve 6 Sanal Kullanıcı',
    desc: 'Teknik, görsel, mobil, SEO, Lighthouse ve WCAG 2.1 AA denetimleri paralel yürütülür; 6 profil izole bağlamda siteyi test eder.',
    detail: 'Playwright · axe-core · Lighthouse · Güvenlik kısıtı',
  },
  {
    num: '03',
    icon: FileCheck2,
    title: 'Adaptif Doğrulama ve Kanıtlı Rapor',
    desc: 'PB-ABD motoru riskli sayfaları önceliklendirir, bulguları ikinci profille doğrular ve 0–100 puanlı A4 PDF raporu üretir.',
    detail: 'PII maskeleme · Sürüm farkı · İndirilebilir PDF',
  },
];

export function WorkflowSection() {
  const [active, setActive] = useState(0);

  return (
    <section id="nasil-calisir" aria-labelledby="nasil-calisir-baslik" className="relative py-14 sm:py-20">
      <div className="mb-10 max-w-2xl space-y-2">
        <span className="font-mono text-xs font-medium uppercase tracking-widest text-accent">
          Nasıl Çalışır?
        </span>
        <h2
          id="nasil-calisir-baslik"
          className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl"
        >
          Üç aşamalı otonom denetim süreci
        </h2>
      </div>

      {/* Bağlantılı İnteraktif Süreç Hattı */}
      <div className="relative">
        {/* Masaüstünde kartları birbirine bağlayan animasyonlu SVG sinyal hattı */}
        <svg
          viewBox="0 0 1000 24"
          className="pointer-events-none mb-4 hidden h-6 w-full md:block"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <line x1="80" y1="12" x2="920" y2="12" stroke="currentColor" className="text-border" strokeWidth="1.5" />
          <line
            x1="80"
            y1="12"
            x2="920"
            y2="12"
            stroke="url(#wf-line-grad)"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
          <defs>
            <linearGradient id="wf-line-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="50%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#34D399" />
            </linearGradient>
          </defs>
          <circle cx="165" cy="12" r="5" fill={active === 0 ? '#38BDF8' : '#6366F1'} />
          <circle cx="500" cy="12" r="5" fill={active === 1 ? '#38BDF8' : '#6366F1'} />
          <circle cx="835" cy="12" r="5" fill={active === 2 ? '#34D399' : '#6366F1'} />
          <circle r="3.5" fill="#38BDF8">
            <animateMotion dur="4.5s" repeatCount="indefinite" path="M165,12 L835,12" />
          </circle>
        </svg>

        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const isSelected = active === idx;
            return (
              <button
                key={s.num}
                type="button"
                onMouseEnter={() => setActive(idx)}
                onFocus={() => setActive(idx)}
                onClick={() => setActive(idx)}
                className={`flex flex-col justify-between rounded-xl border p-6 text-left transition-all duration-200 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                  isSelected
                    ? 'border-primary/60 bg-[var(--elevated)] shadow-lg shadow-black/20'
                    : 'border-border bg-[var(--surface)] hover:border-foreground/20'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-[var(--background)] text-accent">
                      <Icon className="size-4" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-primary">{s.num}</span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-tight text-foreground">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
                </div>

                <div className="mt-5 border-t border-border/70 pt-3 font-mono text-[11px] text-muted-foreground">
                  {s.detail}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
