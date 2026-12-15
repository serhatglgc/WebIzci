import { Bot, Brain, Gauge, Link2, ListOrdered, Palette, Smartphone } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RecentScans } from '@/components/recent-scans';
import { ScanForm } from '@/components/scan-form';

const FEATURES = [
  { icon: Link2, label: 'Kırık bağlantılar', ready: true },
  { icon: Palette, label: 'Görsel ve tasarım hataları', ready: true },
  { icon: Smartphone, label: 'Mobil uyumluluk', ready: true },
  { icon: Gauge, label: 'Performans ve SEO', ready: true },
  { icon: Bot, label: 'Sanal kullanıcı testleri', ready: true },
  { icon: Brain, label: 'Yapay zekâ ile senaryo üretimi', ready: true },
  { icon: ListOrdered, label: 'Önem sıralaması ve çözüm önerileri', ready: true },
];

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Web sitenizi denetleyin</h1>
        <p className="text-muted-foreground">
          Sadece adresi girin; Webİzci siteyi gezsin, hataları bulsun ve kanıtlarıyla raporlasın.
        </p>
      </section>

      <Card>
        <CardContent>
          <ScanForm />
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Son taramalar</CardTitle>
          </CardHeader>
          <CardContent>
            <RecentScans />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Denetim modülleri</CardTitle>
            <CardDescription>Geliştirme durumu</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {FEATURES.map(({ icon: Icon, label, ready }) => (
                <li key={label} className="flex items-center gap-2">
                  <Icon className="size-4 text-primary" />
                  <span className={ready ? '' : 'text-muted-foreground'}>{label}</span>
                  {!ready && <span className="ml-auto text-xs text-muted-foreground">yakında</span>}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
