import AxeBuilder from '@axe-core/playwright';
import type { Severity } from '@webizci/db';
import type { Page } from 'playwright';
import type { AuditFinding } from './types';

function mapAxeImpact(impact?: string | null): Severity {
  switch (impact) {
    case 'critical':
      return 'CRITICAL';
    case 'serious':
      return 'HIGH';
    case 'moderate':
      return 'MEDIUM';
    case 'minor':
      return 'LOW';
    default:
      return 'INFO';
  }
}

/**
 * axe-core kullanarak sayfayı WCAG 2.1 A/AA erişilebilirlik standartlarına göre denetler.
 */
export async function auditPageAccessibility(page: Page): Promise<AuditFinding[]> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  return results.violations.map((v) => {
    const selectors = v.nodes
      .map((n) => (Array.isArray(n.target) ? n.target.join(' ') : String(n.target)))
      .slice(0, 10);

    return {
      category: 'ACCESSIBILITY',
      severity: mapAxeImpact(v.impact),
      title: `Erişilebilirlik (WCAG): ${v.help}`,
      description: `${v.description} (${v.nodes.length} öğe etkilendi, kural: ${v.id}).`,
      recommendation: `${v.help}. Ayrıntılı WCAG rehberi: ${v.helpUrl}`,
      selector: selectors[0],
      evidence: [
        {
          type: 'DOM',
          data: {
            ruleId: v.id,
            impact: v.impact,
            helpUrl: v.helpUrl,
            affectedCount: v.nodes.length,
            selectors,
          },
        },
      ],
    };
  });
}
