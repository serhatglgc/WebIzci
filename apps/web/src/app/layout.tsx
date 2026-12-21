import type { Metadata } from 'next';
import Link from 'next/link';
import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import { WebIzciLogo } from '@/components/brand-logo';
import { Navbar } from '@/components/navbar';
import { ThemeProvider } from '@/components/theme-provider';
import { ToastProvider } from '@/components/toast';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://webizci.com'),
  title: 'Webİzci (Web İzci) — Yapay Zekâ Destekli Web Kalite ve Hata Denetim Platformu',
  description:
    'Webİzci (Web İzci) ile tek bir URL girerek web sitenizi sanal kullanıcılarla test edin. Kırık bağlantılar, performans, erişilebilirlik (WCAG), mobil uyum ve SEO sorunlarını kanıtlarıyla keşfedin.',
  keywords: [
    'Webİzci',
    'Web İzci',
    'webizci',
    'web sitesi analiz',
    'kırık link kontrolü',
    'SEO analizi',
    'erişilebilirlik testi',
    'WCAG',
    'Lighthouse',
    'otonom web testi',
  ],
  alternates: {
    canonical: 'https://webizci.com',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/favicon-48x48.png', type: 'image/png', sizes: '48x48' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: '/favicon.ico',
  },
  openGraph: {
    type: 'website',
    locale: 'tr_TR',
    url: 'https://webizci.com',
    siteName: 'Webİzci',
    title: 'Webİzci — Yapay Zekâ Destekli Otonom Web Kalite Denetimi',
    description:
      'Tek bir URL ile web sitenizi 6 sanal kullanıcı profiliyle test edin; kırık link, performans, erişilebilirlik ve SEO raporunu kanıtlarıyla alın.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Webİzci — Otonom Web Kalite ve Hata Denetim Platformu',
    description:
      'Tek bir URL ile web sitenizi sanal kullanıcılarla test edin. Performans, erişilebilirlik, SEO ve UX sorunlarını keşfedin.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Webİzci',
  alternateName: ['Web İzci', 'webizci.com'],
  url: 'https://webizci.com',
  image: 'https://webizci.com/icon-192.png',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Web',
  inLanguage: 'tr',
  description:
    'Tek bir URL ile web sitelerini sanal kullanıcı profilleriyle otonom olarak denetleyen performans, erişilebilirlik, SEO ve UX analiz platformu.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'TRY',
  },
};

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('webizci-theme');
    var light = t === 'light';
    document.documentElement.classList.toggle('light', light);
    document.documentElement.classList.toggle('dark', !light);
  } catch (e) {}
})();
`;

const googleTagScript = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="tr"
      suppressHydrationWarning
      className={`dark ${GeistSans.variable} ${GeistMono.variable}`}
    >
      <head>
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-M4GQ9JTR" />
        <script dangerouslySetInnerHTML={{ __html: googleTagScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen flex flex-col">
        <ThemeProvider>
          <ToastProvider>
            <Navbar />
            <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8">
              {children}
            </main>

            {/* 9. PROFESYONEL FOOTER */}
            <footer className="mt-10 border-t border-border/80 bg-[var(--surface)]/70">
              <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="grid gap-10 md:grid-cols-12">
                  {/* Marka */}
                  <div className="space-y-3 md:col-span-5">
                    <Link href="/" className="inline-flex items-center gap-2.5">
                      <WebIzciLogo className="size-7" />
                      <span className="text-base font-semibold tracking-tight text-foreground">
                        Webİzci
                      </span>
                    </Link>
                    <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                      Yapay zekâ destekli, 6 sanal kullanıcı profili ve PB-ABD adaptif hata keşif
                      algoritmasıyla çalışan otonom web kalite denetim platformu.
                    </p>
                  </div>

                  {/* Ürün */}
                  <div className="space-y-3 md:col-span-2">
                    <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground">
                      Platform
                    </h3>
                    <ul className="space-y-2 text-xs text-muted-foreground">
                      <li>
                        <Link href="/#nasil-calisir" className="hover:text-foreground">
                          Hakkında
                        </Link>
                      </li>
                      <li>
                        <a
                          href="https://github.com/serhatglgc/WebIzci#readme"
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-foreground"
                        >
                          Dokümantasyon
                        </a>
                      </li>
                      <li>
                        <Link href="/scans/demo" className="hover:text-foreground">
                          Örnek Rapor
                        </Link>
                      </li>
                    </ul>
                  </div>

                  {/* Yasal & Gizlilik */}
                  <div className="space-y-3 md:col-span-3">
                    <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground">
                      Güvenlik ve Yasal
                    </h3>
                    <ul className="space-y-2 text-xs text-muted-foreground">
                      <li>
                        <a
                          href="https://github.com/serhatglgc/WebIzci/blob/main/GOREVLER.md"
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-foreground"
                        >
                          Gizlilik Politikası ve Maskeleme
                        </a>
                      </li>
                      <li>
                        <a
                          href="https://github.com/serhatglgc/WebIzci/blob/main/docs/ADAPTIVE_ALGORITHM.md"
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-foreground"
                        >
                          Kullanım Koşulları (İzinli Test)
                        </a>
                      </li>
                    </ul>
                  </div>

                  {/* İletişim & GitHub */}
                  <div className="space-y-3 md:col-span-2">
                    <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground">
                      Bağlantılar
                    </h3>
                    <ul className="space-y-2 text-xs text-muted-foreground">
                      <li>
                        <a href="mailto:serhatglgc@gmail.com" className="hover:text-foreground">
                          İletişim
                        </a>
                      </li>
                      <li>
                        <a
                          href="https://github.com/serhatglgc/WebIzci"
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-foreground"
                        >
                          GitHub
                        </a>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row">
                  <span>© 2026 Webİzci</span>
                  <span className="font-mono text-[11px]">
                    Playwright · Lighthouse · axe-core · PB-ABD
                  </span>
                </div>
              </div>
            </footer>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
