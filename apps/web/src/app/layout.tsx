import type { Metadata } from 'next';
import Link from 'next/link';
import { ScanSearch } from 'lucide-react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Webİzci — Web Kalite ve Hata Denetimi',
  description: 'Yapay zekâ destekli otonom web kalite ve hata denetim sistemi',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className="min-h-screen">
        <header className="border-b bg-card">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <ScanSearch className="size-5 text-primary" />
              Webİzci
            </Link>
            <span className="text-sm text-muted-foreground">Web Kalite ve Hata Denetimi</span>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
