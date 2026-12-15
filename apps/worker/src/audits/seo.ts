import type { Page } from 'playwright';
import type { AuditFinding } from './types';

/**
 * Sayfa düzeyinde temel SEO ve HTML meta denetimleri:
 * title, meta description, h1, canonical, img alt, html lang, viewport.
 */
export async function auditPageSeo(page: Page): Promise<AuditFinding[]> {
  const findings: AuditFinding[] = [];

  const data = await page.evaluate(() => {
    const title = (document.title ?? '').trim();
    const metaDesc =
      document.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() ?? '';
    const h1s = Array.from(document.querySelectorAll('h1')).map((el) =>
      (el.textContent ?? '').trim(),
    );
    const canonical =
      document.querySelector('link[rel="canonical"]')?.getAttribute('href')?.trim() ?? '';
    const lang = document.documentElement.getAttribute('lang')?.trim() ?? '';
    const viewport =
      document.querySelector('meta[name="viewport"]')?.getAttribute('content')?.trim() ?? '';
    // Dekoratif görsellerin kasıtlı boş alt="" niteliği geçerlidir; yalnızca alt niteliği hiç olmayanlar eksik sayılır
    const imgsWithoutAlt = Array.from(document.querySelectorAll('img'))
      .filter((img) => !img.hasAttribute('alt'))
      .map((img) => img.getAttribute('src') ?? '(src yok)');

    return { title, metaDesc, h1s, canonical, lang, viewport, imgsWithoutAlt };
  });

  if (!data.title) {
    findings.push({
      category: 'SEO',
      severity: 'HIGH',
      title: 'Sayfa başlığı (<title>) eksik',
      description: 'Sayfada <title> etiketi bulunmuyor veya boş.',
      recommendation: 'Her sayfa için benzersiz ve 30–60 karakter aralığında bir <title> etiketi ekleyin.',
      selector: 'head > title',
      evidence: [{ type: 'DOM', data: { title: data.title } }],
    });
  } else if (data.title.length < 10 || data.title.length > 65) {
    findings.push({
      category: 'SEO',
      severity: 'LOW',
      title: 'Sayfa başlığı (<title>) uzunluğu ideal değil',
      description: `Sayfa başlığı ${data.title.length} karakter ("${data.title.slice(0, 80)}").`,
      recommendation: 'Arama sonuçlarında kesilmemesi için başlığı 10–65 karakter arasında tutun.',
      selector: 'head > title',
      evidence: [{ type: 'DOM', data: { title: data.title, length: data.title.length } }],
    });
  }

  if (!data.metaDesc) {
    findings.push({
      category: 'SEO',
      severity: 'MEDIUM',
      title: 'Meta açıklama (description) eksik',
      description: 'Sayfada <meta name="description"> etiketi bulunamadı.',
      recommendation: 'Sayfanın içeriğini özetleyen 120–160 karakterlik bir meta description ekleyin.',
      selector: 'head > meta[name="description"]',
      evidence: [{ type: 'DOM', data: { metaDesc: null } }],
    });
  } else if (data.metaDesc.length > 160) {
    findings.push({
      category: 'SEO',
      severity: 'LOW',
      title: 'Meta açıklama çok uzun',
      description: `Meta description ${data.metaDesc.length} karakter (önerilen ≤ 160).`,
      recommendation: 'Arama motorlarında kesilmemesi için açıklamayı 160 karakterin altına kısaltın.',
      selector: 'head > meta[name="description"]',
      evidence: [{ type: 'DOM', data: { length: data.metaDesc.length } }],
    });
  }

  if (data.h1s.length === 0) {
    findings.push({
      category: 'SEO',
      severity: 'MEDIUM',
      title: 'Ana başlık (<h1>) eksik',
      description: 'Sayfada hiç <h1> etiketi bulunamadı.',
      recommendation: 'Sayfanın ana konusunu belirten tek bir <h1> başlığı ekleyin.',
      selector: 'h1',
      evidence: [{ type: 'DOM', data: { h1Count: 0 } }],
    });
  } else if (data.h1s.length > 1) {
    findings.push({
      category: 'SEO',
      severity: 'LOW',
      title: `Birden fazla <h1> başlığı (${data.h1s.length} adet)`,
      description: `Sayfada ${data.h1s.length} adet <h1> etiketi bulundu.`,
      recommendation: 'Başlık hiyerarşisi için tek bir <h1> kullanın, alt başlıkları <h2>–<h6> yapın.',
      selector: 'h1',
      evidence: [{ type: 'DOM', data: { h1Count: data.h1s.length, h1s: data.h1s.slice(0, 5) } }],
    });
  }

  if (!data.canonical) {
    findings.push({
      category: 'SEO',
      severity: 'LOW',
      title: 'Canonical bağlantısı eksik',
      description: 'Sayfada <link rel="canonical"> etiketi tanımlı değil.',
      recommendation: 'Yinelenen içerik sorunlarını önlemek için kanonik URL tanımlayın.',
      selector: 'head > link[rel="canonical"]',
      evidence: [{ type: 'DOM', data: { canonical: null } }],
    });
  }

  if (data.imgsWithoutAlt.length > 0) {
    findings.push({
      category: 'SEO',
      severity: 'MEDIUM',
      title: `Alt metni eksik görseller (${data.imgsWithoutAlt.length} adet)`,
      description: `${data.imgsWithoutAlt.length} görselde açıklayıcı alt niteliği eksik.`,
      recommendation:
        'Her anlamlı görsele açıklayıcı bir alt="..." metni ekleyin; dekoratif görselleri CSS ile verin veya boş alt kullanın.',
      selector: 'img:not([alt])',
      evidence: [
        {
          type: 'DOM',
          data: { count: data.imgsWithoutAlt.length, sample: data.imgsWithoutAlt.slice(0, 10) },
        },
      ],
    });
  }

  if (!data.lang) {
    findings.push({
      category: 'ACCESSIBILITY',
      severity: 'LOW',
      title: 'HTML dil niteliği (lang) eksik',
      description: '<html> etiketinde lang niteliği bulunmuyor.',
      recommendation: 'Ekran okuyucular ve arama motorları için <html lang="tr"> gibi dil kodu ekleyin.',
      selector: 'html',
      evidence: [{ type: 'DOM', data: { lang: null } }],
    });
  }

  if (!data.viewport) {
    findings.push({
      category: 'MOBILE',
      severity: 'HIGH',
      title: 'Mobil viewport meta etiketi eksik',
      description: 'Sayfada <meta name="viewport"> etiketi bulunmuyor.',
      recommendation:
        'Mobil cihazlarda doğru ölçekleme için <meta name="viewport" content="width=device-width, initial-scale=1"> ekleyin.',
      selector: 'head > meta[name="viewport"]',
      evidence: [{ type: 'DOM', data: { viewport: null } }],
    });
  }

  return findings;
}

/**
 * Site genelinde robots.txt ve sitemap.xml varlığını kontrol eder.
 */
export async function auditSiteSeo(origin: string, userAgent: string): Promise<AuditFinding[]> {
  const findings: AuditFinding[] = [];
  let sitemapUrl = `${origin}/sitemap.xml`;

  // robots.txt
  try {
    const res = await fetch(`${origin}/robots.txt`, {
      headers: { 'User-Agent': userAgent },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      findings.push({
        category: 'SEO',
        severity: 'LOW',
        title: 'robots.txt dosyası bulunamadı',
        description: `${origin}/robots.txt isteği HTTP ${res.status} döndürdü.`,
        recommendation: 'Arama motoru tarayıcılarını yönlendirmek için kök dizine robots.txt ekleyin.',
        evidence: [{ type: 'NETWORK', data: { url: `${origin}/robots.txt`, status: res.status } }],
      });
    } else {
      const body = await res.text();
      const match = body.match(/^Sitemap:\s*(\S+)/im);
      if (match?.[1]) sitemapUrl = match[1];
    }
  } catch {
    findings.push({
      category: 'SEO',
      severity: 'LOW',
      title: 'robots.txt erişilemedi',
      description: `${origin}/robots.txt okunurken ağ hatası oluştu.`,
      recommendation: 'robots.txt dosyasının erişilebilir olduğunu doğrulayın.',
    });
  }

  // sitemap.xml
  try {
    const res = await fetch(sitemapUrl, {
      method: 'HEAD',
      headers: { 'User-Agent': userAgent },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      findings.push({
        category: 'SEO',
        severity: 'LOW',
        title: 'sitemap.xml dosyası bulunamadı',
        description: `${sitemapUrl} isteği HTTP ${res.status} döndürdü.`,
        recommendation:
          'Arama motorlarının tüm sayfaları keşfetmesi için geçerli bir XML site haritası (sitemap.xml) yayınlayın.',
        evidence: [{ type: 'NETWORK', data: { url: sitemapUrl, status: res.status } }],
      });
    }
  } catch {
    findings.push({
      category: 'SEO',
      severity: 'LOW',
      title: 'sitemap.xml erişilemedi',
      description: `${sitemapUrl} kontrol edilirken ağ hatası oluştu.`,
      recommendation: 'Site haritasının erişilebilir olduğunu doğrulayın.',
    });
  }

  return findings;
}
