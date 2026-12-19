import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { AdaptiveShowcase } from '@/components/adaptive-showcase';
import { BentoModules } from '@/components/bento-modules';
import { HeroScanVisual } from '@/components/hero-scan-visual';
import { InteractiveReportPreview } from '@/components/interactive-report-preview';
import { PersonaSimulator } from '@/components/persona-simulator';
import { ScanForm } from '@/components/scan-form';
import { WorkflowSection } from '@/components/workflow-section';

export default function HomePage() {
  return (
    <div className="relative overflow-x-clip">
      {/* Arka planda tüm sayfa boyunca hafif nokta dokusu */}
      <div
        aria-hidden="true"
        className="bg-dot-grid pointer-events-none fixed inset-0 -z-10 opacity-40 [mask-image:radial-gradient(ellipse_85%_75%_at_50%_20%,black_30%,transparent_100%)]"
      />

      {/* 2. HERO SECTION — Tam genişlik, iki sütunlu asimetrik kompozisyon */}
      <section className="relative py-8 sm:py-12 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Sol sütun (~55%) */}
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-[var(--surface)] px-3.5 py-1 text-xs font-medium text-muted-foreground">
              <span className="size-1.5 rounded-full bg-accent animate-pulse-soft" />
              Yapay Zekâ Destekli Web Denetimi
            </div>

            <h1 className="text-[38px] font-semibold leading-[1.06] tracking-[-0.035em] text-foreground sm:text-[52px] lg:text-[64px] xl:text-[70px]">
              Web sitenizin{' '}
              <span className="bg-gradient-to-r from-primary via-accent to-accent bg-clip-text text-transparent">
                görünmeyen hatalarını
              </span>{' '}
              keşfedin.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-[17px]">
              Tek bir URL ile web sitenizi sanal kullanıcılarla test edin. Performans,
              erişilebilirlik, SEO ve kullanıcı deneyimi sorunlarını kanıtlarıyla birlikte keşfedin.
            </p>

            <div className="max-w-xl pt-1">
              <ScanForm />
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 font-mono text-xs text-muted-foreground">
              <span>Kaynak kod gerektirmez</span>
              <span className="text-border">·</span>
              <span>İzinli &amp; güvenli mod</span>
              <span className="text-border">·</span>
              <Link
                href="/scans/demo"
                className="inline-flex items-center gap-1 text-accent hover:underline"
              >
                Örnek raporu incele <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </div>

          {/* Sağ sütun (~45%) — İnteraktif Web Tarama Görselleştirmesi */}
          <div className="lg:col-span-5">
            <HeroScanVisual />
          </div>
        </div>
      </section>

      {/* Bölümler arası yumuşak geçiş çizgisi */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-border to-transparent" />

      {/* 3. DENETİM MODÜLLERİ — Asimetrik Bento Grid */}
      <BentoModules />

      <div className="h-px w-full bg-gradient-to-r from-transparent via-border to-transparent" />

      {/* 4. İNTERAKTİF SANAL KULLANICI SİMÜLASYONU */}
      <PersonaSimulator />

      <div className="h-px w-full bg-gradient-to-r from-transparent via-border to-transparent" />

      {/* 5. ADAPTİF HATA KEŞİF MOTORU (PB-ABD) */}
      <AdaptiveShowcase />

      <div className="h-px w-full bg-gradient-to-r from-transparent via-border to-transparent" />

      {/* 6. NASIL ÇALIŞIR? — Animasyonlu bağlantılı 3 aşama */}
      <WorkflowSection />

      <div className="h-px w-full bg-gradient-to-r from-transparent via-border to-transparent" />

      {/* 7. İNTERAKTİF ÖRNEK RAPOR */}
      <InteractiveReportPreview />

      {/* 8. SON DENETİM ÇAĞRISI (FINAL CTA) */}
      <section aria-labelledby="son-cagri-baslik" className="relative py-14 sm:py-20">
        <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-[var(--surface)] px-6 py-12 text-center shadow-2xl shadow-black/30 sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-56 max-w-2xl rounded-full bg-gradient-to-r from-primary/20 via-accent/15 to-primary/20 blur-3xl"
          />
          <div className="relative z-10 mx-auto max-w-2xl space-y-5">
            <h2
              id="son-cagri-baslik"
              className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              Web siteniz gerçekten kusursuz mu?
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              İlk denetiminizi başlatın ve gözden kaçan sorunları kanıtlarıyla keşfedin.
            </p>
            <div className="pt-2 text-left">
              <ScanForm />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
