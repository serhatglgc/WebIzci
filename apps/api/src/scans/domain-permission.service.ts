import { Injectable, BadRequestException } from '@nestjs/common';

export interface PermissionCheckResult {
  allowed: boolean;
  mode: 'local' | 'allowlist' | 'meta-verified' | 'passive-only';
  reason: string;
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

/**
 * Görev 12 — İzin Denetimi:
 * - Yerel test siteleri (localhost, 127.0.0.1, *.local) doğrudan tam aktif teste izinli.
 * - ALLOWED_DOMAINS ortam değişkenindeki alan adları izinli.
 * - REQUIRE_DOMAIN_VERIFICATION=true ise dış alan adlarında <meta name="webizci-verify"> doğrulanır.
 */
@Injectable()
export class DomainPermissionService {
  private readonly allowlist: Set<string>;
  private readonly requireVerification: boolean;

  constructor() {
    const raw = process.env.ALLOWED_DOMAINS ?? 'books.toscrape.com,example.com';
    this.allowlist = new Set(
      raw
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    );
    this.requireVerification = process.env.REQUIRE_DOMAIN_VERIFICATION === 'true';
  }

  async verifyTarget(targetUrl: string): Promise<PermissionCheckResult> {
    let parsed: URL;
    try {
      parsed = new URL(targetUrl);
    } catch {
      throw new BadRequestException('Geçersiz URL biçimi');
    }

    const host = parsed.hostname.toLowerCase();
    if (LOCAL_HOSTS.has(host) || host.endsWith('.local')) {
      return { allowed: true, mode: 'local', reason: 'Yerel test ortamı izinli' };
    }

    if (this.allowlist.has(host)) {
      return { allowed: true, mode: 'allowlist', reason: `${host} izinli alan adı listesinde` };
    }

    if (!this.requireVerification) {
      return {
        allowed: true,
        mode: 'passive-only',
        reason: 'Doğrulama zorunlu değil; yıkıcı eylemler kapalı (güvenli mod)',
      };
    }

    // Dış sitede <meta name="webizci-verify" content="..."> kontrolü
    try {
      const res = await fetch(parsed.origin, {
        headers: { 'User-Agent': 'WebIzciVerify/0.1' },
        signal: AbortSignal.timeout(6_000),
      });
      if (res.ok) {
        const html = await res.text();
        if (/<meta\s+[^>]*name=["']webizci-verify["'][^>]*>/i.test(html)) {
          return {
            allowed: true,
            mode: 'meta-verified',
            reason: `${host} meta etiketi ile doğrulandı`,
          };
        }
      }
    } catch {
      // erişilemedi
    }

    throw new BadRequestException(
      `${host} alan adı doğrulanmadı. Aktif test için ALLOWED_DOMAINS listesine ekleyin veya siteye <meta name="webizci-verify" content="ok"> etiketi yerleştirin.`,
    );
  }
}
