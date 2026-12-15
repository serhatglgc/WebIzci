import type { FindingCategory } from '@webizci/db';
import type { AuditFinding } from '../audits';
import type { LlmProvider } from '../llm';

const CATEGORY_REFERENCES: Record<FindingCategory, { label: string; url: string }> = {
  BROKEN_LINK: { label: 'MDN HTTP Durum Kodları', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status' },
  TECHNICAL: { label: 'MDN Web Hata Ayıklama', url: 'https://developer.mozilla.org/en-US/docs/Learn/Tools_and_testing' },
  SEO: { label: 'Google Arama Temelleri (SEO)', url: 'https://developers.google.com/search/docs/fundamentals/seo-starter-guide' },
  PERFORMANCE: { label: 'web.dev Core Web Vitals', url: 'https://web.dev/articles/vitals' },
  ACCESSIBILITY: { label: 'W3C WCAG 2.1 Rehberi', url: 'https://www.w3.org/TR/WCAG21/' },
  VISUAL: { label: 'web.dev Duyarlı Tasarım', url: 'https://web.dev/learn/design/' },
  MOBILE: { label: 'web.dev Mobil Kullanılabilirlik', url: 'https://web.dev/articles/accessible-tap-targets' },
  UX: { label: 'web.dev Kullanıcı Deneyimi', url: 'https://web.dev/explore/usable' },
  SECURITY: { label: 'MDN Web Güvenliği', url: 'https://developer.mozilla.org/en-US/docs/Web/Security' },
};

/**
 * Her bulgunun çözüm önerisine ilgili standart kaynak (WCAG, MDN, web.dev) bağlantısını ekler.
 * LLM erişilebilirse en kritik bulgular için bağlama özel kısa rehber açıklaması üretir.
 */
export function enrichRecommendation(finding: AuditFinding): AuditFinding {
  const ref = CATEGORY_REFERENCES[finding.category];
  let rec = finding.recommendation?.trim() || 'İlgili bileşeni ve sunucu yanıtını inceleyerek sorunu giderin.';

  if (ref && !rec.includes('http://') && !rec.includes('https://')) {
    rec = `${rec} (Kaynak: ${ref.label} — ${ref.url})`;
  }

  return { ...finding, recommendation: rec };
}

/**
 * İsteğe bağlı olarak LLM ile yüksek öncelikli bulgulara bağlama özel Türkçe çözüm rehberi ekler.
 * Kod düzeltmesi üretmez; yalnızca yazılı rehberlik sağlar.
 */
export async function enrichTopFindingsWithLlm(
  findings: AuditFinding[],
  llm: LlmProvider,
  maxItems = 5,
): Promise<AuditFinding[]> {
  const enriched = findings.map(enrichRecommendation);
  if (llm.name === 'heuristic-fallback') return enriched;

  let count = 0;
  for (let i = 0; i < enriched.length && count < maxItems; i++) {
    const f = enriched[i];
    if (f.severity !== 'CRITICAL' && f.severity !== 'HIGH') continue;
    count++;
    try {
      const tip = await llm.generateText(
        [
          {
            role: 'system',
            content:
              'Kısa ve net bir Türkçe web kalite danışmanısın. Kod bloğu yazmadan, 1-2 cümlelik somut çözüm rehberi ver.',
          },
          {
            role: 'user',
            content: `Kategori: ${f.category}\nBaşlık: ${f.title}\nAçıklama: ${f.description}`,
          },
        ],
        { maxTokens: 120, timeoutMs: 10_000 },
      );
      const clean = tip.trim();
      if (clean) {
        enriched[i] = { ...f, recommendation: `${clean} ${f.recommendation}` };
      }
    } catch {
      // LLM zaman aşımında mevcut kural tabanlı öneri korunur
    }
  }

  return enriched;
}
