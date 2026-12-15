import type { Metadata } from 'next';
import Link from 'next/link';
import { ScanSearch, Sparkles } from 'lucide-react';
import { ApiStatusPill } from '@/components/api-status-pill';
import './globals.css';

export const metadata: Metadata = {
  title: 'Webİzci — Otonom Web Kalite ve Hata Denetim Platformu',
  description: 'Yapay zekâ destekli otonom web kalite, güvenlik, performans ve erişilebilirlik denetim platformu',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className="min-h-screen flex flex-col">
        <header className="sticky top-0 z-40 border-b border-border/70 bg-white/80 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-6">
              <Link href="/" className="flex items-center gap-2.5 group">
                <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-500 text-white shadow-sm shadow-indigo-500/25 transition-transform group-hover:scale-105">
                  <ScanSearch className="size-5" />
                </span>
                <div className="leading-tight">
                  <span className="block text-base font-bold tracking-tight text-slate-900">
                    Webİzci
                  </span>
                  <span className="hidden text-[11px] font-medium text-muted-foreground sm:block">
                    Otonom Web Denetim Platformu
                  </span>
                </div>
              </Link>

              <nav className="hidden items-center gap-1 md:flex">
                <Link
                  href="/"
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-accent hover:text-slate-900"
                >
                  Denetim Paneli
                </Link>
                <Link
                  href="/scans/demo"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
                >
                  <Sparkles className="size-3.5" />
                  Örnek Rapor
                </Link>
              </nav>
            </div>

            <div className="flex items-center gap-3">
              <ApiStatusPill />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>

        <footer className="border-t border-border/60 bg-white/60 py-5 text-center text-xs text-muted-foreground">
          Webİzci · Yapay Zekâ Destekli Otonom Web Kalite ve Hata Denetim Sistemi · Bitirme Projesi
        </footer>
      </body>
    </html>
  );
}
