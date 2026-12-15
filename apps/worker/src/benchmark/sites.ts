import { createServer, type Server } from 'node:http';
import type { FindingCategory } from '@webizci/db';

export interface GroundTruthBug {
  id: string;
  category: FindingCategory;
  description: string;
  /** Bulgunun bu ground-truth hatasıyla eşleşip eşleşmediğini kontrol eder */
  match: (finding: { category: string; title: string; description: string }) => boolean;
}

export interface BenchmarkSiteSpec {
  id: string;
  name: string;
  bugs: GroundTruthBug[];
  createHttpServer: () => Server;
}

const has = (text: string, re: RegExp) => re.test(text);

function buildEcommerceSite(): BenchmarkSiteSpec {
  const bugs: GroundTruthBug[] = [
    { id: 'ec-1', category: 'SECURITY', description: 'HTTPS yok', match: (f) => has(f.title, /HTTPS/i) },
    { id: 'ec-2', category: 'SECURITY', description: 'Güvensiz oturum çerezi', match: (f) => has(f.title, /çerez bayrakları/i) },
    { id: 'ec-3', category: 'SECURITY', description: 'localStorage içinde hassas token', match: (f) => has(f.title, /localStorage/i) },
    { id: 'ec-4', category: 'TECHNICAL', description: 'Konsol JS hatası', match: (f) => has(f.title, /Konsol JavaScript/i) },
    { id: 'ec-5', category: 'TECHNICAL', description: 'Başarısız API isteği (500)', match: (f) => has(f.title, /Başarısız API/i) },
    { id: 'ec-6', category: 'TECHNICAL', description: 'Uzantı–Content-Type uyuşmazlığı', match: (f) => has(f.title, /Content-Type uyuşmazlığı/i) },
    { id: 'ec-7', category: 'SEO', description: 'Meta description eksik', match: (f) => has(f.title, /Meta açıklama/i) },
    { id: 'ec-8', category: 'SEO', description: 'Canonical bağlantısı eksik', match: (f) => has(f.title, /Canonical/i) },
    { id: 'ec-9', category: 'SEO', description: 'Görsel alt metni eksik', match: (f) => has(f.title, /Alt metni eksik/i) },
    { id: 'ec-10', category: 'SEO', description: 'robots.txt eksik', match: (f) => has(f.title, /robots\.txt/i) },
    { id: 'ec-11', category: 'SEO', description: 'sitemap.xml eksik', match: (f) => has(f.title, /sitemap\.xml/i) },
    { id: 'ec-12', category: 'BROKEN_LINK', description: 'Kırık ürün sayfası (404)', match: (f) => f.category === 'BROKEN_LINK' && has(f.title + f.description, /404/i) },
    { id: 'ec-13', category: 'MOBILE', description: 'Mobilde yatay taşma', match: (f) => has(f.title, /Yatay taşma/i) },
    { id: 'ec-14', category: 'VISUAL', description: 'Örtüşen etkileşimli düğmeler', match: (f) => has(f.title, /öğe örtüşmesi/i) },
    { id: 'ec-15', category: 'MOBILE', description: 'Küçük dokunma hedefi', match: (f) => has(f.title, /Küçük dokunma/i) },
    { id: 'ec-16', category: 'VISUAL', description: 'Okunamayan küçük yazı', match: (f) => has(f.title, /küçük yazı boyutu/i) },
    { id: 'ec-17', category: 'ACCESSIBILITY', description: 'WCAG erişilebilirlik ihlali', match: (f) => f.category === 'ACCESSIBILITY' && has(f.title, /WCAG/i) },
    { id: 'ec-18', category: 'ACCESSIBILITY', description: 'Görünür klavye odak göstergesi eksik', match: (f) => has(f.title, /odak göstergesi/i) },
    { id: 'ec-19', category: 'TECHNICAL', description: 'Geçersiz form girişinde yakalanmamış JS hatası', match: (f) => has(f.title, /Yakalanmamış JavaScript/i) },
  ];

  return {
    id: 'ecommerce',
    name: 'Demo E-Ticaret Sitesi',
    bugs,
    createHttpServer: () =>
      createServer((req, res) => {
        if (req.url === '/') {
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Set-Cookie': 'cart_session=abc; Path=/',
          });
          res.end(`<!doctype html>
            <html lang="tr">
              <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <title>Demo Mağaza — Ana Sayfa</title>
                <script src="/analytics.js"></script>
                <style>
                  body { margin: 0; font-family: sans-serif; }
                  button:focus, a:focus, input:focus { outline: none; box-shadow: none; }
                  .hero-banner { width: 1600px; height: 50px; background: #f3f4f6; }
                  #btn-1 { position: absolute; left: 20px; top: 80px; width: 90px; height: 48px; }
                  #btn-2 { position: absolute; left: 35px; top: 90px; width: 90px; height: 48px; }
                  #mini-tag { position: absolute; left: 20px; top: 150px; width: 18px; height: 18px; padding: 0; }
                  .fineprint { margin-top: 190px; font-size: 9px; color: #ccc; background: #fff; }
                </style>
              </head>
              <body>
                <div class="hero-banner">Kampanya</div>
                <h1>Demo Mağaza</h1>
                <nav>
                  <a href="/products">Ürünler</a>
                  <a href="/missing-product">Eski Kampanya</a>
                </nav>
                <img src="/banner.png">
                <button id="btn-1">Sepete Ekle</button>
                <button id="btn-2">Favori</button>
                <button id="mini-tag"></button>
                <p class="fineprint">Kampanya koşulları</p>
                <script>
                  localStorage.setItem('auth_token', 'jwt-123');
                  console.error('Fiyat servisi uyarısı');
                  fetch('/api/prices');
                </script>
              </body>
            </html>`);
          return;
        }
        if (req.url === '/products') {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<!doctype html>
            <html lang="tr">
              <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <title>Ürünler — Demo Mağaza</title>
                <meta name="description" content="Tüm ürünler listesi.">
                <link rel="canonical" href="/products">
              </head>
              <body>
                <h1>Ürünler</h1>
                <form novalidate onsubmit="event.preventDefault(); applyCoupon();">
                  <input id="coupon" type="text" placeholder="Kupon kodu">
                  <button id="apply-btn" type="submit">Uygula</button>
                </form>
                <script>
                  function applyCoupon() {
                    const v = document.getElementById('coupon').value;
                    if (!v || v.length < 4 || v.includes('<')) {
                      fetch('/api/coupon-fail');
                      throw new Error('Kupon doğrulama hatası');
                    }
                  }
                </script>
              </body>
            </html>`);
          return;
        }
        if (req.url === '/analytics.js') {
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end('// wrong mime');
          return;
        }
        if (req.url === '/banner.png') {
          res.writeHead(200, { 'Content-Type': 'image/png' });
          res.end(Buffer.alloc(0));
          return;
        }
        if (req.url === '/api/prices' || req.url === '/api/coupon-fail') {
          res.writeHead(500);
          res.end('error');
          return;
        }
        res.writeHead(404);
        res.end('Not Found');
      }),
  };
}

function buildPortalSite(): BenchmarkSiteSpec {
  const bugs: GroundTruthBug[] = [
    { id: 'bp-1', category: 'SECURITY', description: 'HTTPS yok', match: (f) => has(f.title, /HTTPS/i) },
    { id: 'bp-2', category: 'SEO', description: 'Sayfa başlığı (<title>) eksik', match: (f) => has(f.title, /<title>/i) },
    { id: 'bp-3', category: 'SEO', description: 'Meta description eksik', match: (f) => has(f.title, /Meta açıklama/i) },
    { id: 'bp-4', category: 'SEO', description: 'Birden fazla H1', match: (f) => has(f.title, /Birden fazla <h1>/i) },
    { id: 'bp-5', category: 'SEO', description: 'Canonical eksik', match: (f) => has(f.title, /Canonical/i) },
    { id: 'bp-6', category: 'MOBILE', description: 'Viewport meta eksik', match: (f) => has(f.title, /viewport/i) },
    { id: 'bp-7', category: 'ACCESSIBILITY', description: 'HTML lang eksik', match: (f) => has(f.title, /dil niteliği/i) },
    { id: 'bp-8', category: 'SEO', description: 'robots.txt eksik', match: (f) => has(f.title, /robots\.txt/i) },
    { id: 'bp-9', category: 'SEO', description: 'sitemap.xml eksik', match: (f) => has(f.title, /sitemap\.xml/i) },
    { id: 'bp-10', category: 'BROKEN_LINK', description: 'Kırık arşiv bağlantısı (404)', match: (f) => f.category === 'BROKEN_LINK' && has(f.title + f.description, /404/i) },
    { id: 'bp-11', category: 'ACCESSIBILITY', description: 'WCAG erişilebilirlik ihlali', match: (f) => f.category === 'ACCESSIBILITY' && has(f.title, /WCAG/i) },
    { id: 'bp-12', category: 'TECHNICAL', description: 'Yorum formunda yakalanmamış JS hatası', match: (f) => has(f.title, /Yakalanmamış JavaScript/i) },
  ];

  return {
    id: 'portal',
    name: 'Haber / Blog Portalı',
    bugs,
    createHttpServer: () =>
      createServer((req, res) => {
        if (req.url === '/') {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<!doctype html>
            <html>
              <head><meta charset="utf-8"></head>
              <body>
                <h1>Manşet 1</h1>
                <h1>Manşet 2</h1>
                <a href="/article">Makaleyi Oku</a>
                <a href="/archive-2020">Eski Arşiv</a>
                <input type="text" id="search-box">
              </body>
            </html>`);
          return;
        }
        if (req.url === '/article') {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<!doctype html>
            <html lang="tr">
              <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <title>Örnek Makale Başlığı</title>
                <meta name="description" content="Makale özeti.">
                <link rel="canonical" href="/article">
              </head>
              <body>
                <h1>Örnek Makale</h1>
                <form novalidate onsubmit="event.preventDefault(); postComment();">
                  <input id="comment-email" type="email" placeholder="E-posta">
                  <button type="submit">Yorum Gönder</button>
                </form>
                <script>
                  function postComment() {
                    const email = document.getElementById('comment-email').value;
                    if (!email.includes('@')) throw new Error('Geçersiz yorum e-postası');
                  }
                </script>
              </body>
            </html>`);
          return;
        }
        res.writeHead(404);
        res.end('Not Found');
      }),
  };
}

function buildSaasSite(): BenchmarkSiteSpec {
  const bugs: GroundTruthBug[] = [
    { id: 'ss-1', category: 'SECURITY', description: 'HTTPS yok', match: (f) => has(f.title, /HTTPS/i) },
    { id: 'ss-2', category: 'SECURITY', description: 'Güvensiz API çerezi', match: (f) => has(f.title, /çerez bayrakları/i) },
    { id: 'ss-3', category: 'TECHNICAL', description: 'Başarısız telemetri API (500)', match: (f) => has(f.title, /Başarısız API/i) },
    { id: 'ss-4', category: 'SEO', description: 'Ana başlık (<h1>) eksik', match: (f) => has(f.title, /Ana başlık \(<h1>\) eksik/i) },
    { id: 'ss-5', category: 'SEO', description: 'Canonical eksik', match: (f) => has(f.title, /Canonical/i) },
    { id: 'ss-6', category: 'SEO', description: 'robots.txt eksik', match: (f) => has(f.title, /robots\.txt/i) },
    { id: 'ss-7', category: 'SEO', description: 'sitemap.xml eksik', match: (f) => has(f.title, /sitemap\.xml/i) },
    { id: 'ss-8', category: 'MOBILE', description: 'Küçük dokunma hedefi', match: (f) => has(f.title, /Küçük dokunma/i) },
    { id: 'ss-9', category: 'VISUAL', description: 'Ekran dışı öğe', match: (f) => has(f.title, /Ekran dışında/i) },
    { id: 'ss-10', category: 'ACCESSIBILITY', description: 'WCAG erişilebilirlik ihlali', match: (f) => f.category === 'ACCESSIBILITY' && has(f.title, /WCAG/i) },
    { id: 'ss-11', category: 'ACCESSIBILITY', description: 'Eksik klavye odak göstergesi', match: (f) => has(f.title, /odak göstergesi/i) },
    { id: 'ss-12', category: 'TECHNICAL', description: 'Ayarlar formunda yakalanmamış JS hatası', match: (f) => has(f.title, /Yakalanmamış JavaScript/i) },
  ];

  return {
    id: 'saas',
    name: 'SaaS Yönetim Paneli',
    bugs,
    createHttpServer: () =>
      createServer((req, res) => {
        if (req.url === '/') {
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Set-Cookie': 'api_key_cookie=k123; Path=/',
          });
          res.end(`<!doctype html>
            <html lang="tr">
              <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <title>SaaS Panel — Genel Bakış</title>
                <meta name="description" content="Yönetim paneli özet ekranı.">
                <style>
                  button:focus, a:focus, input:focus { outline: none; box-shadow: none; }
                  #offscreen-badge { position: absolute; left: 2400px; top: 40px; width: 80px; height: 30px; }
                  #tiny-icon { width: 20px; height: 20px; padding: 0; }
                </style>
              </head>
              <body>
                <div id="offscreen-badge">Bildirim</div>
                <a href="/settings">Ayarlar</a>
                <button id="tiny-icon"></button>
                <script>fetch('/api/telemetry');</script>
              </body>
            </html>`);
          return;
        }
        if (req.url === '/settings') {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<!doctype html>
            <html lang="tr">
              <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <title>Ayarlar — SaaS Panel</title>
                <meta name="description" content="Hesap ayarları.">
                <link rel="canonical" href="/settings">
              </head>
              <body>
                <h1>Ayarlar</h1>
                <form novalidate onsubmit="event.preventDefault(); saveSettings();">
                  <input id="webhook" type="text" placeholder="Webhook URL">
                  <button type="submit">Kaydet</button>
                </form>
                <script>
                  function saveSettings() {
                    const u = document.getElementById('webhook').value;
                    if (!u.startsWith('https://')) throw new Error('Geçersiz webhook adresi');
                  }
                </script>
              </body>
            </html>`);
          return;
        }
        if (req.url === '/api/telemetry') {
          res.writeHead(500);
          res.end('err');
          return;
        }
        res.writeHead(404);
        res.end('Not Found');
      }),
  };
}

export const BENCHMARK_SITES: BenchmarkSiteSpec[] = [
  buildEcommerceSite(),
  buildPortalSite(),
  buildSaasSite(),
];
