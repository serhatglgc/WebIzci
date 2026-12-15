const SKIP_EXTENSIONS =
  /\.(pdf|zip|rar|7z|gz|tar|exe|dmg|msi|jpg|jpeg|png|gif|webp|svg|ico|bmp|mp3|mp4|avi|mov|webm|woff2?|ttf|eot|css|js|json|xml|txt|docx?|xlsx?|pptx?)$/i;

/** URL'yi karşılaştırılabilir biçime getirir (hash'i atar, /index.html ve sondaki / işaretini düzenler) */
export function normalizeUrl(raw: string, base?: string): string | null {
  try {
    const url = new URL(raw, base);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    url.hash = '';
    if (url.pathname.endsWith('/index.html') || url.pathname.endsWith('/index.htm')) {
      url.pathname = url.pathname.replace(/\/index\.html?$/i, '/');
    }
    if (url.pathname !== '/' && url.pathname.endsWith('/')) {
      url.pathname = url.pathname.slice(0, -1);
    }
    return url.toString();
  } catch {
    return null;
  }
}

/** Tarayıcı ile gezilecek bir sayfa mı? (aynı köken + HTML olması muhtemel) */
export function isCrawlable(url: string, origin: string): boolean {
  const u = new URL(url);
  return u.origin === origin && !SKIP_EXTENSIONS.test(u.pathname);
}
