import type { AuditFinding } from './types';

export interface LinkCheckResult {
  url: string;
  finalUrl: string;
  statusCode: number | null;
  redirectChain: string[];
  isLoop: boolean;
  retried: boolean;
  initialError: string | null;
  error: string | null;
}

const MAX_REDIRECTS = 10;

async function fetchWithOneRetry(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<{ res?: Response; retried: boolean; initialError: string | null; error: string | null }> {
  let initialError: string | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      return { res, retried: attempt > 0, initialError, error: null };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt === 0) {
        initialError = msg;
        continue;
      }
      return { retried: true, initialError, error: msg };
    }
  }
  return { retried: true, initialError, error: initialError };
}

/**
 * Bir URL'yi yönlendirmeleri adım adım izleyerek kontrol eder.
 * - Zaman aşımı / geçici ağ hatalarında kalıcı kırık bağlantı saymadan önce 1 kez yeniden dener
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
  let retried = false;
  let initialError: string | null = null;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let attempt = await fetchWithOneRetry(
      current,
      { method, redirect: 'manual', headers: { 'User-Agent': opts.userAgent } },
      timeoutMs,
    );
    if (attempt.retried) retried = true;
    if (attempt.initialError && !initialError) initialError = attempt.initialError;

    if (!attempt.res) {
      return {
        url: targetUrl,
        finalUrl: current,
        statusCode: null,
        redirectChain: chain,
        isLoop: false,
        retried,
        initialError,
        error: attempt.error ?? 'Ağ hatası',
      };
    }

    let res = attempt.res;
    // Bazı sunucular HEAD'i reddeder; GET ile tekrar dene
    if (method === 'HEAD' && (res.status === 405 || res.status === 403 || res.status === 501)) {
      method = 'GET';
      attempt = await fetchWithOneRetry(
        current,
        { method: 'GET', redirect: 'manual', headers: { 'User-Agent': opts.userAgent } },
        timeoutMs,
      );
      if (attempt.retried) retried = true;
      if (attempt.initialError && !initialError) initialError = attempt.initialError;
      if (!attempt.res) {
        return {
          url: targetUrl,
          finalUrl: current,
          statusCode: null,
          redirectChain: chain,
          isLoop: false,
          retried,
          initialError,
          error: attempt.error ?? 'Ağ hatası',
        };
      }
      res = attempt.res;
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
          retried,
          initialError,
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
          retried,
          initialError,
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
      retried,
      initialError,
      error: null,
    };
  }

  return {
    url: targetUrl,
    finalUrl: current,
    statusCode: null,
    redirectChain: chain,
    isLoop: true,
    retried,
    initialError,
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
