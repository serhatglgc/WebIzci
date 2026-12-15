import type { FindingCategory, Severity } from '@webizci/db';
import type { AuditFinding } from '../audits';
import { ALL_PERSONA_IDS, type PersonaId } from '../personas';

export interface PriorityWeights {
  w1: number; // hata yoğunluğu
  w2: number; // profil çeşitliliği
  w3: number; // önem derecesi
  w4: number; // keşfedilmemişlik
}

export const DEFAULT_PRIORITY_WEIGHTS: PriorityWeights = {
  w1: 0.3,
  w2: 0.25,
  w3: 0.25,
  w4: 0.2,
};

export const SEVERITY_WEIGHT: Record<Severity, number> = {
  CRITICAL: 1.0,
  HIGH: 0.75,
  MEDIUM: 0.5,
  LOW: 0.25,
  INFO: 0.1,
};

export interface AreaStats {
  url: string;
  visits: number;
  findings: AuditFinding[];
  personasTested: Set<PersonaId>;
  personasWithFindings: Set<PersonaId>;
}

export interface AreaPriorityScore {
  url: string;
  score: number;
  components: {
    bugDensity: number;
    personaDiversity: number;
    severityScore: number;
    unexplored: number;
  };
}

/**
 * Profil Tabanlı Adaptif Hata Keşif Öncelik Formülü:
 * P(a) = w1·D(a) + w2·V(a) + w3·S(a) + w4·U(a)
 */
export function computeAreaPriority(
  area: AreaStats,
  maxFindingsAcrossAreas: number,
  totalPersonas = ALL_PERSONA_IDS.length,
  weights: PriorityWeights = DEFAULT_PRIORITY_WEIGHTS,
): AreaPriorityScore {
  const denom = Math.max(1, maxFindingsAcrossAreas);
  const bugDensity = Math.min(1, area.findings.length / denom);
  const personaDiversity =
    totalPersonas > 0 ? Math.min(1, area.personasWithFindings.size / totalPersonas) : 0;

  let severityScore = 0;
  for (const f of area.findings) {
    const w = SEVERITY_WEIGHT[f.severity] ?? 0.1;
    if (w > severityScore) severityScore = w;
  }

  const unexplored = 1 / (1 + Math.max(0, area.visits));

  const score =
    weights.w1 * bugDensity +
    weights.w2 * personaDiversity +
    weights.w3 * severityScore +
    weights.w4 * unexplored;

  return {
    url: area.url,
    score: Number(score.toFixed(4)),
    components: {
      bugDensity: Number(bugDensity.toFixed(4)),
      personaDiversity: Number(personaDiversity.toFixed(4)),
      severityScore: Number(severityScore.toFixed(4)),
      unexplored: Number(unexplored.toFixed(4)),
    },
  };
}

/** Tüm alanları öncelik puanına göre azalan sırada dizer */
export function rankAreas(
  areas: AreaStats[],
  weights: PriorityWeights = DEFAULT_PRIORITY_WEIGHTS,
): AreaPriorityScore[] {
  const maxFindings = areas.reduce((m, a) => Math.max(m, a.findings.length), 1);
  return areas
    .map((a) => computeAreaPriority(a, maxFindings, ALL_PERSONA_IDS.length, weights))
    .sort((a, b) => b.score - a.score);
}

const CATEGORY_TO_PERSONA: Record<FindingCategory, PersonaId[]> = {
  MOBILE: ['mobile', 'novice'],
  VISUAL: ['mobile', 'novice'],
  ACCESSIBILITY: ['keyboard', 'novice'],
  PERFORMANCE: ['slow_network', 'impatient'],
  TECHNICAL: ['careless', 'impatient', 'novice'],
  BROKEN_LINK: ['novice', 'impatient'],
  UX: ['careless', 'impatient', 'mobile'],
  SECURITY: ['careless', 'novice'],
  SEO: ['novice'],
};

/**
 * Bir alanda henüz denenmemiş ve mevcut bulgu kategorilerine en uygun tamamlayıcı profili seçer.
 */
export function selectComplementaryPersona(area: AreaStats): PersonaId {
  const counts = new Map<PersonaId, number>();
  for (const f of area.findings) {
    for (const p of CATEGORY_TO_PERSONA[f.category] ?? ['novice']) {
      counts.set(p, (counts.get(p) ?? 0) + 1);
    }
  }

  // Önce bu alanda henüz denenmemiş en ilgili profili seç
  const preferred = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([p]) => p);

  for (const p of preferred) {
    if (!area.personasTested.has(p)) return p;
  }
  for (const p of ALL_PERSONA_IDS) {
    if (!area.personasTested.has(p)) return p;
  }
  return preferred[0] ?? 'careless';
}
