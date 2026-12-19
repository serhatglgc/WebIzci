'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { ApiStatusPill } from '@/components/api-status-pill';
import { WebIzciLogo } from '@/components/brand-logo';
import { useTheme } from '@/components/theme-provider';

const NAV_LINKS = [
  { href: '/', label: 'Denetim Paneli' },
  { href: '/#nasil-calisir', label: 'Nasıl Çalışır?' },
  { href: '/scans/demo', label: 'Örnek Rapor' },
  { href: '/history', label: 'Denetim Geçmişi' },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-200 ${
        scrolled
          ? 'border-b border-border/80 bg-[var(--glass-bg)] backdrop-blur-md'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="group flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
          >
            <WebIzciLogo className="size-7 transition-transform duration-200 group-hover:scale-105" />
            <span className="text-[15px] font-semibold tracking-tight text-foreground">
              Webİzci
            </span>
          </Link>

          <nav aria-label="Ana gezinme" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : !item.href.includes('#') && pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                    active
                      ? 'bg-[var(--elevated)] text-foreground'
                      : 'text-muted-foreground hover:bg-[var(--surface)] hover:text-foreground'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ApiStatusPill />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
            className="flex size-8 items-center justify-center rounded-md border border-border bg-[var(--surface)] text-muted-foreground transition-colors duration-150 hover:border-foreground/20 hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/60 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menüyü aç veya kapat"
            aria-expanded={mobileOpen}
            className="flex size-8 items-center justify-center rounded-md border border-border bg-[var(--surface)] text-muted-foreground md:hidden"
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobil gezinme"
          className="border-b border-border bg-[var(--surface)] px-4 py-3 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-[var(--elevated)] hover:text-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
