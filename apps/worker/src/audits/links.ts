import type { AuditFinding } from './types';

export interface LinkCheckResult {
  url: string;
  finalUrl: string;
  statusCode: number | null;
  redirectChain: string[];
  isLoop: boolean;
  error: string | null;
}

const MAX_REDIRECTS = 10;

/**
 * Bir URL'yi yönlendirmeleri adım adım izleyerek kontrol eder.
 * - Yönlendirme döngüsünü (loop) tespit eder
 * - Uzun yönlendirme zincirlerini (≥ 3 atlama) raporlar
 * - 4xx / 5xx veya zaman aşımı hatalarını yakalar
 */
export async function checkUrlWithRedirects(
  targetUrl: string,
  opts: { userAgent: string; timeoutMs?: number },
): Promise<LinkCheckResult> {
  const timeoutMs = opts.timeoutMs ?? 10_000;
  const chain: string[] = [targetUrl];
  const visited = new Set<string>([targetUrl]);
  let current = targetUrl;
  let method: 'HEAD' | 'GET' = 'HEAD';

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let res: Response;
    try {
      res = await fetch(current, {
        method,
        redirect: 'manual',
        headers: { 'User-Agent': opts.userAgent },
        signal: AbortSignal.timeout(timeoutMs),
      });
      // Bazı sunucular HEAD'i reddeder; GET ile tekrar dene
      if (method === 'HEAD' && (res.status === 405 || res.status === 403 || res.status === 501)) {
        method = 'GET';
        res = await fetch(current, {
          method: 'GET',
          redirect: 'manual',
          headers: { 'User-Agent': opts.userAgent },
          signal: AbortSignal.timeout(timeoutMs),
        });
      }
    } catch (err) {
      return {
        url: targetUrl,
        finalUrl: current,
        statusCode: null,
        redirectChain: chain,
        isLoop: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }

    const location = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && location) {
      let nextUrl: string;
      try {
        nextUrl = new URL(location, current).toString();
      } catch {
        return {
          url: targetUrl,
          finalUrl: current,
          statusCode: res.status,
          redirectChain: chain,
          isLoop: false,
          error: `Geçersiz Location başlığı: ${location}`,
        };
      }

      if (visited.has(nextUrl)) {
        chain.push(nextUrl);
        return {
          url: targetUrl,
          finalUrl: nextUrl,
          statusCode: res.status,
          redirectChain: chain,
          isLoop: true,
          error: 'Yönlendirme döngüsü tespit edildi',
        };
      }

      visited.add(nextUrl);
      chain.push(nextUrl);
      current = nextUrl;
      continue;
    }

    return {
      url: targetUrl,
      finalUrl: current,
      statusCode: res.status,
      redirectChain: chain,
      isLoop: false,
      error: null,
    };
  }

  return {
    url: targetUrl,
    finalUrl: current,
    statusCode: null,
    redirectChain: chain,
    isLoop: true,
    error: `Çok fazla yönlendirme (>${MAX_REDIRECTS})`,
  };
}

/**
 * Bir bağlantı listesini eşzamanlılık sınırı ile kontrol edip bulgulara dönüştürür.
 */
export async function auditLinks(
  urls: string[],
  opts: { userAgent: string; concurrency?: number; timeoutMs?: number },
): Promise<AuditFinding[]> {
  const unique = [...new Set(urls)];
  const concurrency = opts.concurrency ?? 5;
  const findings: AuditFinding[] = [];

  for (let i = 0; i < unique.length; i += concurrency) {
    const batch = unique.slice(i, i + concurrency);
    const results = await Promise.all(
      batch.map((u) => checkUrlWithRedirects(u, { userAgent: opts.userAgent, timeoutMs: opts.timeoutMs })),
    );

    for (const r of results) {
      if (r.isLoop) {
        findings.push({
          category: 'TECHNICAL',
          severity: 'HIGH',
          title: 'Yönlendirme döngüsü tespit edildi',
          description: `${r.url} adresi sonsuz yönlendirme döngüsüne giriyor (${r.redirectChain.join(' → ')}).`,
          recommendation:
            'Sunucu veya ters vekil (reverse proxy) yönlendirme kurallarındaki döngüyü giderin.',
          evidence: [{ type: 'NETWORK', data: { ...r } }],
        });
      } else if (r.error) {
        findings.push({
          category: 'BROKEN_LINK',
          severity: 'MEDIUM',
          title: 'Erişilemeyen bağlantı',
          description: `${r.url} adresine ulaşılamadı: ${r.error}`,
          recommendation: 'Hedef adresin geçerli ve erişilebilir olduğunu doğrulayın veya bağlantıyı kaldırın.',
          evidence: [{ type: 'NETWORK', data: { ...r } }],
        });
      } else if (r.statusCode !== null && r.statusCode >= 400) {
        findings.push({
          category: 'BROKEN_LINK',
          severity: r.statusCode >= 500 ? 'HIGH' : 'MEDIUM',
          title: `Kırık dış/kaynak bağlantısı (HTTP ${r.statusCode})`,
          description: `${r.url} adresi HTTP ${r.statusCode} döndürdü.`,
          recommendation: 'Bağlantıyı geçerli bir adresle değiştirin veya kaldırın.',
          evidence: [{ type: 'NETWORK', data: { ...r } }],
        });
      } else if (r.redirectChain.length >= 4) {
        // 4 URL = 3+ atlama (hop)
        findings.push({
          category: 'TECHNICAL',
          severity: 'LOW',
          title: `Uzun yönlendirme zinciri (${r.redirectChain.length - 1} atlama)`,
          description: `${r.url} nihai adrese (${r.finalUrl}) ${r.redirectChain.length - 1} yönlendirme ile ulaşıyor.`,
          recommendation:
            'Bağlantıyı doğrudan nihai URL’ye güncelleyerek gereksiz yönlendirmeleri ve gecikmeyi azaltın.',
          evidence: [{ type: 'NETWORK', data: { ...r } }],
        });
      }
    }
  }

  return findings;
}
