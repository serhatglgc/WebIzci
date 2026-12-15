import Link from 'next/link';
import {
  Bot,
  Brain,
  CheckCircle2,
  Gauge,
  Link2,
  ListOrdered,
  Palette,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RecentScans } from '@/components/recent-scans';
import { ScanForm } from '@/components/scan-form';

const FEATURES = [
  {
    icon: Link2,
    label: 'Kırık Bağlantı & Yönlendirme',
    desc: '4xx/5xx, zaman aşımı tekrarı, zincir ve döngü tespiti',
    tone: 'bg-blue-50 text-blue-600',
  },
  {
    icon: Palette,
    label: 'Görsel & Tasarım Analizi',
    desc: 'Taşma, örtüşme, ekran dışı öğeler ve işaretli kanıtlar',
    tone: 'bg-violet-50 text-violet-600',
  },
  {
    icon: Smartphone,
    label: 'Mobil & WCAG Erişilebilirlik',
    desc: '3 ekran boyutu, dokunma hedefleri ve axe-core AA',
    tone: 'bg-emerald-50 text-emerald-600',
  },
  {
    icon: Gauge,
    label: 'Performans & SEO',
    desc: 'Lighthouse Core Web Vitals, meta etiketler, sitemap',
    tone: 'bg-amber-50 text-amber-600',
  },
  {
    icon: Bot,
    label: '6 Sanal Kullanıcı Profili',
    desc: 'Acemi, sabırsız, dikkatsiz, mobil, klavye, 3G ağ',
    tone: 'bg-indigo-50 text-indigo-600',
  },
  {
    icon: Brain,
    label: 'PB-ABD Adaptif Motor',
    desc: 'Öncelik puanlı senaryo üretimi ve yeniden doğrulama',
    tone: 'bg-rose-50 text-rose-600',
  },
  {
    icon: ListOrdered,
    label: 'Puanlama, Diff & PDF Rapor',
    desc: '0–100 kalite puanı, sürüm farkı ve A4 PDF çıktısı',
    tone: 'bg-cyan-50 text-cyan-600',
  },
];

const STATS = [
  { value: '6 Profil', label: 'İzole Sanal Kullanıcı' },
  { value: '9 Kategori', label: 'Ağırlıklı Kalite Puanı' },
  { value: 'WCAG 2.1 AA', label: 'Otomatik Erişilebilirlik' },
  { value: 'PB-ABD', label: 'Adaptif Hata Keşfi' },
];

export default function HomePage() {
  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-indigo-100 bg-white/90 p-6 shadow-sm sm:p-10">
        <div className="mx-auto max-w-3xl space-y-6 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="size-3.5" />
            Yapay Zekâ Destekli Otonom Web Kalite Denetimi
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Tek bir URL ile sitenizi{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-blue-500 bg-clip-text text-transparent">
                uçtan uca denetleyin
              </span>
            </h1>
            <p className="mx-auto max-w-2xl text-sm text-muted-foreground sm:text-base">
              Webİzci; kaynak kod gerektirmeden teknik, görsel, mobil, SEO, performans ve
              erişilebilirlik hatalarını 6 farklı sanal kullanıcı profiliyle keşfeder ve
              kanıtlarıyla raporlar.
            </p>
          </div>

          <div className="pt-2 text-left">
            <ScanForm />
          </div>
        </div>

        {/* Stat Strip */}
        <div className="mt-8 grid grid-cols-2 gap-3 border-t border-border/60 pt-6 sm:grid-cols-4">
          {STATS.map((st) => (
            <div key={st.label} className="text-center">
              <div className="text-base font-bold text-slate-900 sm:text-lg">{st.value}</div>
              <div className="text-xs text-muted-foreground">{st.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Son Taramalar + Hızlı Bilgi */}
      <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <Card className="border-border/80 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Son Taramalar</CardTitle>
              <CardDescription>Geçmiş denetimler ve kalite puanları</CardDescription>
            </div>
            <Link
              href="/scans/demo"
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Örnek Rapor →
            </Link>
          </CardHeader>
          <CardContent>
            <RecentScans />
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-indigo-600" />
              Denetim Modülleri
            </CardTitle>
            <CardDescription>Tüm çekirdek modüller aktif</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {FEATURES.map(({ icon: Icon, label, desc, tone }) => (
                <li key={label} className="flex items-start gap-3">
                  <span className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg ${tone}`}>
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{label}</span>
                      <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                    </div>
                    <p className="text-xs text-muted-foreground">{desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
