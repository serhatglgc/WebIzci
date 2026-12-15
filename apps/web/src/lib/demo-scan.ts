import { computeQualityScore, type ScanDetail, type ScanDiffResult } from '@webizci/shared';

const DEMO_FINDINGS: ScanDetail['findings'] = [
  {
    id: 'demo-f1',
    category: 'SECURITY',
    severity: 'CRITICAL',
    title: 'Güvenli çerez bayrakları eksik: session_token',
    description:
      '"session_token" çerezinde Secure, HttpOnly ve SameSite=Lax bayrakları tanımlı değil.',
    recommendation:
      'Oturum çerezlerini Secure, HttpOnly ve SameSite=Lax bayraklarıyla oluşturun. (Kaynak: MDN Web Güvenliği — https://developer.mozilla.org/en-US/docs/Web/Security)',
    selector: null,
    pageUrl: 'https://demo-magaza.webizci.local/',
    persona: null,
    evidence: [
      {
        id: 'ev-1',
        type: 'NETWORK',
        hasFile: false,
        data: { name: 'session_token', secure: false, httpOnly: false, sameSite: 'None' },
      },
    ],
  },
  {
    id: 'demo-f2',
    category: 'TECHNICAL',
    severity: 'HIGH',
    title: '[Dikkatsiz Kullanıcı] Yakalanmamış JavaScript hatası',
    description:
      'Kupon formuna geçersiz metin girilip gönderildiğinde yakalanmamış istisna oluştu ve /api/coupon isteği HTTP 500 döndürdü. [2 farklı profille doğrulandı: careless, novice]',
    recommendation:
      'Form doğrulamasını hem istemci hem sunucu tarafında yapın, hata yakalama (try/catch) ekleyin. (Kaynak: MDN Web Hata Ayıklama — https://developer.mozilla.org/en-US/docs/Learn/Tools_and_testing)',
    selector: '#coupon-form',
    pageUrl: 'https://demo-magaza.webizci.local/products',
    persona: 'careless',
    evidence: [
      {
        id: 'ev-2',
        type: 'CONSOLE',
        hasFile: false,
        data: { message: 'Error: Kupon doğrulama hatası', endpoint: '/api/coupon', status: 500 },
      },
    ],
  },
  {
    id: 'demo-f3',
    category: 'MOBILE',
    severity: 'HIGH',
    title: 'Yatay taşma (overflow) — Mobil (390×844)',
    description: 'Sayfa genişliği (1600px) mobil ekran genişliğini (390px) aşıyor.',
    recommendation:
      'Sabit genişlikli (.hero-banner) bloğunu max-width: 100% veya responsive Grid ile değiştirin. (Kaynak: web.dev Duyarlı Tasarım — https://web.dev/learn/design/)',
    selector: '.hero-banner',
    pageUrl: 'https://demo-magaza.webizci.local/',
    persona: 'mobile',
    evidence: [
      {
        id: 'ev-3',
        type: 'DOM',
        hasFile: false,
        data: { viewport: 'mobile', viewportWidth: 390, scrollWidth: 1600, selector: '.hero-banner' },
      },
    ],
  },
  {
    id: 'demo-f4',
    category: 'VISUAL',
    severity: 'HIGH',
    title: 'Etkileşimli öğe örtüşmesi — Mobil (390×844)',
    description: 'Sepete Ekle (#btn-1) ve Favori (#btn-2) düğmeleri %48 oranında üst üste biniyor.',
    recommendation:
      'Mutlak konumlandırmayı kaldırıp Flex/Grid gap aralığı kullanın. (Kaynak: web.dev Duyarlı Tasarım — https://web.dev/learn/design/)',
    selector: '#btn-1',
    pageUrl: 'https://demo-magaza.webizci.local/',
    persona: 'mobile',
    evidence: [
      {
        id: 'ev-4',
        type: 'DOM',
        hasFile: false,
        data: { overlaps: [{ a: '#btn-1', b: '#btn-2', ratio: 0.48 }] },
      },
    ],
  },
  {
    id: 'demo-f5',
    category: 'ACCESSIBILITY',
    severity: 'MEDIUM',
    title: '[Klavye Kullanıcısı] Görünür klavye odak göstergesi (focus ring) eksik',
    description:
      'Tab ile gezilen 4 etkileşimli öğede görünür outline veya box-shadow odak çerçevesi tespit edilmedi.',
    recommendation:
      'outline: none yerine :focus-visible ile yüksek kontrastlı odak çerçevesi tanımlayın. (Kaynak: W3C WCAG 2.1 Rehberi — https://www.w3.org/TR/WCAG21/)',
    selector: 'button:focus',
    pageUrl: 'https://demo-magaza.webizci.local/',
    persona: 'keyboard',
    evidence: [
      {
        id: 'ev-5',
        type: 'DOM',
        hasFile: false,
        data: { persona: 'keyboard', invisibleFocusCount: 4 },
      },
    ],
  },
  {
    id: 'demo-f6',
    category: 'BROKEN_LINK',
    severity: 'MEDIUM',
    title: 'Kırık bağlantı (HTTP 404)',
    description: 'https://demo-magaza.webizci.local/missing-product adresi HTTP 404 döndürdü.',
    recommendation:
      'Eski kampanya bağlantısını güncelleyin veya 301 kalıcı yönlendirme tanımlayın. (Kaynak: MDN HTTP Durum Kodları — https://developer.mozilla.org/en-US/docs/Web/HTTP/Status)',
    selector: null,
    pageUrl: 'https://demo-magaza.webizci.local/missing-product',
    persona: 'novice',
    evidence: [
      {
        id: 'ev-6',
        type: 'NETWORK',
        hasFile: false,
        data: { url: 'https://demo-magaza.webizci.local/missing-product', statusCode: 404 },
      },
    ],
  },
  {
    id: 'demo-f7',
    category: 'PERFORMANCE',
    severity: 'MEDIUM',
    title: 'Yavaş LCP (3180 ms)',
    description: 'Largest Contentful Paint 3180 ms sürdü (hedef ≤ 2500 ms).',
    recommendation:
      'Ana görseli WebP biçimine dönüştürün ve fetchpriority="high" ile önceliklendirin. (Kaynak: web.dev Core Web Vitals — https://web.dev/articles/vitals)',
    selector: null,
    pageUrl: 'https://demo-magaza.webizci.local/',
    persona: 'slow_network',
    evidence: [
      {
        id: 'ev-7',
        type: 'NETWORK',
        hasFile: false,
        data: { lcpMs: 3180, cls: 0.04, tbtMs: 140 },
      },
    ],
  },
  {
    id: 'demo-f8',
    category: 'SEO',
    severity: 'LOW',
    title: 'Canonical bağlantısı eksik',
    description: 'Ana sayfada <link rel="canonical"> etiketi tanımlı değil.',
    recommendation:
      'Yinelenen içerik riskini azaltmak için kanonik URL ekleyin. (Kaynak: Google Arama Temelleri — https://developers.google.com/search/docs/fundamentals/seo-starter-guide)',
    selector: 'head > link[rel="canonical"]',
    pageUrl: 'https://demo-magaza.webizci.local/',
    persona: null,
    evidence: [
      { id: 'ev-8', type: 'DOM', hasFile: false, data: { canonical: null } },
    ],
  },
];

const demoQuality = computeQualityScore(DEMO_FINDINGS);

export const DEMO_SCAN: ScanDetail = {
  id: 'demo',
  url: 'https://demo-magaza.webizci.local/',
  status: 'COMPLETED',
  maxPages: 30,
  maxDepth: 3,
  pagesFound: 14,
  pagesScanned: 14,
  score: demoQuality.overall,
  error: null,
  createdAt: '2026-12-15T12:10:00.000Z',
  startedAt: '2026-12-15T12:10:01.000Z',
  finishedAt: '2026-12-15T12:10:35.000Z',
  hasReport: false,
  categoryScores: demoQuality.categories,
  findings: DEMO_FINDINGS,
  pages: [
    { id: 'p1', url: 'https://demo-magaza.webizci.local/', depth: 0, statusCode: 200, contentType: 'text/html', title: 'Demo Mağaza — Ana Sayfa', loadTimeMs: 412, error: null },
    { id: 'p2', url: 'https://demo-magaza.webizci.local/products', depth: 1, statusCode: 200, contentType: 'text/html', title: 'Ürünler — Demo Mağaza', loadTimeMs: 285, error: null },
    { id: 'p3', url: 'https://demo-magaza.webizci.local/missing-product', depth: 1, statusCode: 404, contentType: 'text/html', title: null, loadTimeMs: 98, error: null },
    { id: 'p4', url: 'https://demo-magaza.webizci.local/cart', depth: 1, statusCode: 200, contentType: 'text/html', title: 'Sepetim', loadTimeMs: 310, error: null },
  ],
  personaRuns: [
    { id: 'r1', persona: 'novice', status: 'COMPLETED', steps: 8, findingsCount: 1, startedAt: '2026-12-15T12:10:10.000Z', finishedAt: '2026-12-15T12:10:15.000Z' },
    { id: 'r2', persona: 'impatient', status: 'COMPLETED', steps: 8, findingsCount: 0, startedAt: '2026-12-15T12:10:10.000Z', finishedAt: '2026-12-15T12:10:14.000Z' },
    { id: 'r3', persona: 'careless', status: 'COMPLETED', steps: 8, findingsCount: 1, startedAt: '2026-12-15T12:10:10.000Z', finishedAt: '2026-12-15T12:10:16.000Z' },
    { id: 'r4', persona: 'mobile', status: 'COMPLETED', steps: 7, findingsCount: 2, startedAt: '2026-12-15T12:10:16.000Z', finishedAt: '2026-12-15T12:10:21.000Z' },
    { id: 'r5', persona: 'keyboard', status: 'COMPLETED', steps: 10, findingsCount: 1, startedAt: '2026-12-15T12:10:16.000Z', finishedAt: '2026-12-15T12:10:22.000Z' },
    { id: 'r6', persona: 'slow_network', status: 'COMPLETED', steps: 6, findingsCount: 1, startedAt: '2026-12-15T12:10:16.000Z', finishedAt: '2026-12-15T12:10:26.000Z' },
  ],
};

export const DEMO_DIFF: ScanDiffResult = {
  currentScanId: 'demo',
  previousScanId: 'demo-prev',
  previousCreatedAt: '2026-12-14T18:30:00.000Z',
  scoreDelta: 12,
  added: [
    { id: 'demo-f7', category: 'PERFORMANCE', severity: 'MEDIUM', title: 'Yavaş LCP (3180 ms)', selector: null, pageUrl: 'https://demo-magaza.webizci.local/' },
  ],
  persisting: [
    { id: 'demo-f1', category: 'SECURITY', severity: 'CRITICAL', title: 'Güvenli çerez bayrakları eksik', selector: null, pageUrl: 'https://demo-magaza.webizci.local/' },
  ],
  fixed: [
    { id: 'old-1', category: 'SEO', severity: 'HIGH', title: 'Sayfa başlığı (<title>) eksik', selector: 'head > title', pageUrl: 'https://demo-magaza.webizci.local/' },
    { id: 'old-2', category: 'BROKEN_LINK', severity: 'HIGH', title: 'Kırık ödeme görseli (HTTP 404)', selector: null, pageUrl: 'https://demo-magaza.webizci.local/cart' },
  ],
  outOfScope: [],
};
