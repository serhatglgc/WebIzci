import type { ConsoleMessage, Page, Request, Response } from 'playwright';
import type { AuditFinding } from './types';

const EXTENSION_MIME_RULES: { ext: RegExp; expected: RegExp; label: string }[] = [
  { ext: /\.js$/i, expected: /javascript|ecmascript/i, label: 'JavaScript' },
  { ext: /\.css$/i, expected: /text\/css/i, label: 'CSS' },
  { ext: /\.json$/i, expected: /json/i, label: 'JSON' },
  { ext: /\.(png|jpe?g|gif|webp|avif|ico|bmp)$/i, expected: /^image\//i, label: 'Görsel' },
  { ext: /\.svg$/i, expected: /image\/svg\+xml/i, label: 'SVG' },
  { ext: /\.pdf$/i, expected: /application\/pdf/i, label: 'PDF' },
  { ext: /\.(woff2?|ttf|otf|eot)$/i, expected: /font|octet-stream/i, label: 'Yazı tipi' },
];

export interface RuntimeCollector {
  detach(): void;
  getFindings(pageUrl: string): AuditFinding[];
}

/**
 * Sayfa yüklenmeden önce bağlanır; yükleme boyunca oluşan
 * JS konsol hataları, yakalanmamış istisnalar, başarısız API/kaynak istekleri,
 * karışık içerik (mixed content) ve uzantı–Content-Type uyuşmazlıklarını toplar.
 */
export function attachRuntimeCollector(page: Page): RuntimeCollector {
  const consoleErrors: { text: string; location: string }[] = [];
  const pageErrors: { message: string; stack?: string }[] = [];
  const failedRequests: { url: string; resourceType: string; reason: string }[] = [];
  const errorResponses: { url: string; status: number; resourceType: string; method: string }[] = [];
  const mixedContent: { url: string; resourceType: string }[] = [];
  const mimeMismatches: { url: string; contentType: string; expected: string }[] = [];
  const seenUrls = new Set<string>();

  const onConsole = (msg: ConsoleMessage) => {
    if (msg.type() === 'error') {
      const loc = msg.location();
      consoleErrors.push({
        text: msg.text(),
        location: loc.url ? `${loc.url}:${loc.lineNumber}` : '',
      });
    }
  };

  const onPageError = (err: Error) => {
    pageErrors.push({ message: err.message, stack: err.stack });
  };

  const onRequestFailed = (req: Request) => {
    const reason = req.failure()?.errorText ?? 'Bilinmeyen ağ hatası';
    if (reason === 'net::ERR_ABORTED') return;
    failedRequests.push({
      url: req.url(),
      resourceType: req.resourceType(),
      reason,
    });
  };

  const onResponse = (res: Response) => {
    const req = res.request();
    const resUrl = res.url();
    const status = res.status();
    const resourceType = req.resourceType();

    // Ana belge hatası crawler tarafından kırık sayfa olarak zaten raporlanır
    if (resourceType !== 'document' && status >= 400) {
      errorResponses.push({
        url: resUrl,
        status,
        resourceType,
        method: req.method(),
      });
    }

    // Uzantı ↔ Content-Type uyuşmazlığı (2xx yanıtlarda)
    if (status >= 200 && status < 300) {
      const contentType = (res.headers()['content-type'] ?? '').split(';')[0].trim();
      if (contentType) {
        try {
          const pathname = new URL(resUrl).pathname;
          for (const rule of EXTENSION_MIME_RULES) {
            if (rule.ext.test(pathname) && !rule.expected.test(contentType)) {
              const key = `mime:${resUrl}`;
              if (!seenUrls.has(key)) {
                seenUrls.add(key);
                mimeMismatches.push({ url: resUrl, contentType, expected: rule.label });
              }
              break;
            }
          }
        } catch {
          // geçersiz URL
        }
      }
    }

    // Karışık içerik (HTTP alt kaynağı)
    if (resourceType !== 'document' && resUrl.startsWith('http://')) {
      const key = `mixed:${resUrl}`;
      if (!seenUrls.has(key)) {
        seenUrls.add(key);
        mixedContent.push({ url: resUrl, resourceType });
      }
    }
  };

  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  page.on('requestfailed', onRequestFailed);
  page.on('response', onResponse);

  return {
    detach() {
      page.off('console', onConsole);
      page.off('pageerror', onPageError);
      page.off('requestfailed', onRequestFailed);
      page.off('response', onResponse);
    },

    getFindings(pageUrl: string): AuditFinding[] {
      const findings: AuditFinding[] = [];
      const isHttpsPage = pageUrl.startsWith('https://');

      for (const err of pageErrors) {
        findings.push({
          category: 'TECHNICAL',
          severity: 'HIGH',
          title: 'Yakalanmamış JavaScript hatası',
          description: err.message,
          recommendation:
            'Hata yığınını (stack trace) inceleyin, null/undefined kontrolleri ekleyin ve hata yakalama (try/catch veya Error Boundary) kullanın.',
          evidence: [{ type: 'CONSOLE', data: { message: err.message, stack: err.stack } }],
        });
      }

      for (const err of consoleErrors) {
        findings.push({
          category: 'TECHNICAL',
          severity: 'MEDIUM',
          title: 'Konsol JavaScript hatası',
          description: err.text.slice(0, 400),
          recommendation:
            'Tarayıcı konsolunda hata üreten kodu giderin; üretim ortamında konsol hataları işlevsellik kaybına işaret edebilir.',
          evidence: [{ type: 'CONSOLE', data: { text: err.text, location: err.location } }],
        });
      }

      for (const res of errorResponses) {
        const isApi = res.resourceType === 'xhr' || res.resourceType === 'fetch';
        findings.push({
          category: isApi ? 'TECHNICAL' : 'BROKEN_LINK',
          severity: res.status >= 500 ? 'HIGH' : 'MEDIUM',
          title: isApi
            ? `Başarısız API isteği (HTTP ${res.status})`
            : `Bozuk kaynak (HTTP ${res.status}, ${res.resourceType})`,
          description: `${res.method} ${res.url} isteği HTTP ${res.status} döndürdü.`,
          recommendation: isApi
            ? 'API uç noktasının erişilebilirliğini, yetkilendirmesini ve sunucu günlüklerini kontrol edin.'
            : 'Eksik veya taşınmış kaynağın yolunu düzeltin.',
          evidence: [{ type: 'NETWORK', data: res }],
        });
      }

      for (const req of failedRequests) {
        findings.push({
          category: req.resourceType === 'xhr' || req.resourceType === 'fetch' ? 'TECHNICAL' : 'BROKEN_LINK',
          severity: 'MEDIUM',
          title: `Ağ isteği başarısız (${req.resourceType})`,
          description: `${req.url} yüklenemedi: ${req.reason}`,
          recommendation:
            'Alan adı çözümlemesini, CORS yapılandırmasını veya kaynak erişilebilirliğini doğrulayın.',
          evidence: [{ type: 'NETWORK', data: req }],
        });
      }

      if (isHttpsPage) {
        for (const item of mixedContent) {
          findings.push({
            category: 'SECURITY',
            severity: item.resourceType === 'script' || item.resourceType === 'stylesheet' ? 'HIGH' : 'MEDIUM',
            title: `Karışık içerik (Mixed Content: ${item.resourceType})`,
            description: `HTTPS sayfası güvensiz HTTP kaynağı yüklüyor: ${item.url}`,
            recommendation:
              'Tüm alt kaynak (görsel, betik, stil) bağlantılarını HTTPS olarak güncelleyin.',
            evidence: [{ type: 'NETWORK', data: item }],
          });
        }
      }

      for (const m of mimeMismatches) {
        findings.push({
          category: 'TECHNICAL',
          severity: 'LOW',
          title: 'Dosya uzantısı ve Content-Type uyuşmazlığı',
          description: `${m.url} için beklenen tür ${m.expected}, ancak sunucu "${m.contentType}" döndürdü.`,
          recommendation:
            'Sunucu veya CDN yapılandırmasında dosya uzantısına uygun MIME (Content-Type) başlığını ayarlayın.',
          evidence: [{ type: 'NETWORK', data: m }],
        });
      }

      return findings;
    },
  };
}
