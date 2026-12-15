import type { Page, Response } from 'playwright';
import type { AuditFinding } from './types';

const SENSITIVE_KEY_RE = /(token|jwt|passw(or)?d|secret|api[_-]?key|auth|session[_-]?id|credit|card)/i;
const STORAGE_SIZE_WARN_BYTES = 500 * 1024; // 500 KB

/**
 * Sayfa düzeyinde güvenlik, çerez ve tarayıcı depolaması (localStorage/sessionStorage) denetimi.
 */
export async function auditPageSecurity(
  page: Page,
  response: Response | null,
): Promise<AuditFinding[]> {
  const findings: AuditFinding[] = [];
  const pageUrl = page.url();
  const isHttps = pageUrl.startsWith('https://');

  // 1. HTTPS ve HSTS
  if (!isHttps) {
    findings.push({
      category: 'SECURITY',
      severity: 'HIGH',
      title: 'Sayfa HTTPS üzerinden sunulmuyor',
      description: `${pageUrl} şifrelenmemiş HTTP protokolü kullanıyor.`,
      recommendation: 'SSL/TLS sertifikası edinin ve tüm trafiği HTTPS üzerine yönlendirin.',
      evidence: [{ type: 'NETWORK', data: { url: pageUrl } }],
    });
  } else if (response) {
    const headers = response.headers();
    if (!headers['strict-transport-security']) {
      findings.push({
        category: 'SECURITY',
        severity: 'LOW',
        title: 'HSTS (Strict-Transport-Security) başlığı eksik',
        description: `${pageUrl} yanıtında Strict-Transport-Security başlığı bulunamadı.`,
        recommendation:
          'Tarayıcıların her zaman HTTPS kullanmasını zorunlu kılmak için Strict-Transport-Security başlığı ekleyin.',
        evidence: [{ type: 'NETWORK', data: { url: pageUrl, hsts: null } }],
      });
    }
  }

  // 2. Çerezler (Secure, HttpOnly, SameSite)
  const cookies = await page.context().cookies([pageUrl]);
  for (const c of cookies) {
    const missing: string[] = [];
    if (!c.secure) missing.push('Secure');
    if (!c.httpOnly) missing.push('HttpOnly');
    if (!c.sameSite || c.sameSite === 'None') missing.push('SameSite (Lax/Strict)');

    if (missing.length > 0) {
      const looksSensitive = SENSITIVE_KEY_RE.test(c.name);
      findings.push({
        category: 'SECURITY',
        severity: looksSensitive ? 'HIGH' : 'LOW',
        title: `Güvenli çerez bayrakları eksik: ${c.name}`,
        description: `"${c.name}" çerezinde şu özellikler eksik veya zayıf: ${missing.join(', ')}.`,
        recommendation:
          'Çerezleri oluştururken Secure, HttpOnly ve SameSite=Lax (veya Strict) bayraklarını tanımlayın.',
        evidence: [
          {
            type: 'NETWORK',
            data: {
              name: c.name,
              domain: c.domain,
              secure: c.secure,
              httpOnly: c.httpOnly,
              sameSite: c.sameSite,
            },
          },
        ],
      });
    }
  }

  // 3. Tarayıcı depolaması (localStorage / sessionStorage)
  const storage = await page.evaluate(() => {
    const out: Record<string, { keys: string[]; totalBytes: number }> = {};
    for (const [name, store] of [
      ['localStorage', window.localStorage],
      ['sessionStorage', window.sessionStorage],
    ] as const) {
      const keys: string[] = [];
      let totalBytes = 0;
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i);
        if (!k) continue;
        keys.push(k);
        totalBytes += (k.length + (store.getItem(k)?.length ?? 0)) * 2;
      }
      out[name] = { keys, totalBytes };
    }
    return out;
  });

  for (const [storeName, info] of Object.entries(storage)) {
    const sensitiveKeys = info.keys.filter((k) => SENSITIVE_KEY_RE.test(k));
    if (sensitiveKeys.length > 0) {
      findings.push({
        category: 'SECURITY',
        severity: 'MEDIUM',
        title: `${storeName} içinde hassas olabilecek anahtarlar`,
        description: `${storeName} alanında hassas veri taşıyabilecek anahtarlar bulundu: ${sensitiveKeys.join(', ')}.`,
        recommendation:
          'Oturum belirteçleri ve hassas bilgileri tarayıcı depolaması yerine HttpOnly ve Secure çerezlerde saklayın.',
        evidence: [{ type: 'DOM', data: { storeName, sensitiveKeys } }],
      });
    }

    if (info.totalBytes > STORAGE_SIZE_WARN_BYTES) {
      findings.push({
        category: 'TECHNICAL',
        severity: 'LOW',
        title: `${storeName} yüksek boyut kullanımı`,
        description: `${storeName} yaklaşık ${Math.round(info.totalBytes / 1024)} KB veri tutuyor.`,
        recommendation:
          'Gereksiz verileri temizleyin; tarayıcı depolaması senkron çalıştığı için sayfa performansını etkileyebilir.',
        evidence: [{ type: 'DOM', data: { storeName, totalBytes: info.totalBytes, keyCount: info.keys.length } }],
      });
    }
  }

  return findings;
}

/**
 * Site genelinde HTTP → HTTPS yönlendirmesini kontrol eder.
 */
export async function auditHttpToHttpsRedirect(
  origin: string,
  userAgent: string,
): Promise<AuditFinding[]> {
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return [];
  }

  // Yerel geliştirme adreslerinde 80 portunu deneme
  if (url.protocol !== 'https:' || url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    return [];
  }

  const httpUrl = `http://${url.host}/`;
  try {
    const res = await fetch(httpUrl, {
      method: 'HEAD',
      redirect: 'manual',
      headers: { 'User-Agent': userAgent },
      signal: AbortSignal.timeout(8_000),
    });
    const loc = res.headers.get('location') ?? '';
    const redirectsToHttps = res.status >= 300 && res.status < 400 && loc.startsWith('https://');
    if (!redirectsToHttps) {
      return [
        {
          category: 'SECURITY',
          severity: 'MEDIUM',
          title: 'HTTP → HTTPS otomatik yönlendirme yok',
          description: `${httpUrl} adresi HTTPS’ye yönlendirmiyor (HTTP ${res.status}).`,
          recommendation:
            'Sunucu yapılandırmasında tüm HTTP isteklerini 301 ile HTTPS sürümüne yönlendirin.',
          evidence: [{ type: 'NETWORK', data: { httpUrl, status: res.status, location: loc || null } }],
        },
      ];
    }
  } catch {
    // 80 portu kapalı olabilir — bu bir hata değildir
  }

  return [];
}
