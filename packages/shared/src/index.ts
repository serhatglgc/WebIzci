/**
 * API, işçi (worker) ve web paneli arasında paylaşılan tipler ve puanlama formülleri.
 * Prisma enum'ları ile birebir aynı tutulmalıdır (packages/db/prisma/schema.prisma).
 */

export const SCAN_QUEUE = 'scan';

export const SCAN_STATUSES = ['QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'] as const;
export type ScanStatus = (typeof SCAN_STATUSES)[number];

export const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'] as const;
export type Severity = (typeof SEVERITIES)[number];

export const FINDING_CATEGORIES = [
  'BROKEN_LINK',
  'TECHNICAL',
  'SEO',
  'PERFORMANCE',
  'ACCESSIBILITY',
  'VISUAL',
  'MOBILE',
  'UX',
  'SECURITY',
] as const;
export type FindingCategory = (typeof FINDING_CATEGORIES)[number];

export const EVIDENCE_TYPES = ['SCREENSHOT', 'CONSOLE', 'NETWORK', 'DOM', 'TRACE'] as const;
export type EvidenceType = (typeof EVIDENCE_TYPES)[number];

export const SCAN_LIMITS = {
  maxPages: { default: 30, min: 1, max: 500 },
  maxDepth: { default: 3, min: 0, max: 10 },
} as const;

/** BullMQ iş verisi */
export interface ScanJobData {
  scanId: string;
}

export interface PageSummary {
  id: string;
  url: string;
  depth: number;
  statusCode: number | null;
  contentType: string | null;
  title: string | null;
  loadTimeMs: number | null;
  error: string | null;
}

export interface EvidenceSummary {
  id: string;
  type: EvidenceType;
  hasFile: boolean;
  data: Record<string, unknown> | null;
}

export interface FindingSummary {
  id: string;
  category: FindingCategory;
  severity: Severity;
  title: string;
  description: string;
  recommendation: string | null;
  selector: string | null;
  pageUrl: string | null;
  persona: string | null;
  evidence: EvidenceSummary[];
}

export interface PersonaRunSummary {
  id: string;
  persona: string;
  status: ScanStatus;
  steps: number;
  findingsCount: number;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface CategoryScore {
  category: FindingCategory;
  score: number;
  findingsCount: number;
}

export interface ScanSummary {
  id: string;
  url: string;
  status: ScanStatus;
  maxPages: number;
  maxDepth: number;
  pagesFound: number;
  pagesScanned: number;
  score: number | null;
  error: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface ScanDetail extends ScanSummary {
  pages: PageSummary[];
  findings: FindingSummary[];
  personaRuns: PersonaRunSummary[];
  categoryScores: CategoryScore[];
  hasReport: boolean;
}

/** SSE ile panele gönderilen canlı ilerleme olayları */
export type ScanProgressEvent =
  | { type: 'status'; status: ScanStatus; message?: string }
  | { type: 'page'; page: PageSummary; pagesScanned: number; pagesFound: number }
  | { type: 'finding'; finding: FindingSummary }
  | { type: 'log'; level: 'info' | 'warn' | 'error'; message: string }
  | { type: 'done'; status: ScanStatus; error?: string | null };

export const SEVERITY_RANK: Record<Severity, number> = {
  CRITICAL: 5,
  HIGH: 4,
  MEDIUM: 3,
  LOW: 2,
  INFO: 1,
};

export const CATEGORY_WEIGHTS: Record<FindingCategory, number> = {
  SECURITY: 0.18,
  TECHNICAL: 0.18,
  BROKEN_LINK: 0.14,
  PERFORMANCE: 0.14,
  ACCESSIBILITY: 0.14,
  MOBILE: 0.1,
  VISUAL: 0.06,
  SEO: 0.04,
  UX: 0.02,
};

const SEVERITY_PENALTY: Record<Severity, number> = {
  CRITICAL: 25,
  HIGH: 15,
  MEDIUM: 8,
  LOW: 3,
  INFO: 1,
};

/**
 * Kategori ağırlıklı 0–100 kalite puanı hesaplar.
 * Her kategori 100 puandan başlar; bulguların önem derecesine göre ceza düşülür.
 */
export function computeQualityScore(
  findings: { category: FindingCategory; severity: Severity }[],
): { overall: number; categories: CategoryScore[] } {
  const byCategory = new Map<FindingCategory, { penalty: number; count: number }>();
  for (const cat of FINDING_CATEGORIES) {
    byCategory.set(cat, { penalty: 0, count: 0 });
  }

  for (const f of findings) {
    const entry = byCategory.get(f.category);
    if (!entry) continue;
    entry.count++;
    entry.penalty += SEVERITY_PENALTY[f.severity] ?? 1;
  }

  const categories: CategoryScore[] = [];
  let weightedSum = 0;

  for (const cat of FINDING_CATEGORIES) {
    const entry = byCategory.get(cat)!;
    const score = Math.max(0, Math.min(100, 100 - entry.penalty));
    categories.push({ category: cat, score, findingsCount: entry.count });
    weightedSum += score * CATEGORY_WEIGHTS[cat];
  }

  return {
    overall: Math.round(weightedSum),
    categories,
  };
}

/** Bulguları önem derecesine (kritik → düşük) ve kategori ağırlığına göre sıralar */
export function sortFindingsByPriority<
  T extends { severity: Severity; category: FindingCategory },
>(findings: T[]): T[] {
  return [...findings].sort((a, b) => {
    const sevDiff = (SEVERITY_RANK[b.severity] ?? 0) - (SEVERITY_RANK[a.severity] ?? 0);
    if (sevDiff !== 0) return sevDiff;
    return (CATEGORY_WEIGHTS[b.category] ?? 0) - (CATEGORY_WEIGHTS[a.category] ?? 0);
  });
}

export interface DiffFindingInput {
  id: string;
  category: FindingCategory;
  severity: Severity;
  title: string;
  selector: string | null;
  pageUrl: string | null;
}

export interface ScanDiffResult {
  currentScanId: string;
  previousScanId: string;
  previousCreatedAt: string;
  scoreDelta: number | null;
  added: DiffFindingInput[];
  persisting: DiffFindingInput[];
  fixed: DiffFindingInput[];
  outOfScope: DiffFindingInput[];
}

/** İki tarama arasında aynı bulguyu eşleştirmek için ortak anahtar */
export function buildFindingKey(f: {
  category: FindingCategory;
  title: string;
  selector: string | null;
  pageUrl: string | null;
}): string {
  const cleanTitle = f.title
    .replace(/^\[[^\]]+\]\s*/g, '')
    .replace(/\(\d+\s*adet\)/gi, '')
    .trim()
    .toLowerCase();
  return `${f.category}|${cleanTitle}|${(f.selector ?? '').toLowerCase()}|${(f.pageUrl ?? '').toLowerCase()}`;
}

/**
 * Aynı sitenin iki taramasını karşılaştırır (Görev 50):
 * - added: yeni ortaya çıkan bulgular
 * - persisting: her iki taramada da devam eden bulgular
 * - fixed: yeni taramada kapsam içinde taranan sayfada artık görülmeyen (giderilen) bulgular
 * - outOfScope: önceki bulgunun sayfası yeni taramada hiç taranmadığı için giderildi sayılmayan bulgular
 */
export function compareScans(params: {
  currentScanId: string;
  previousScanId: string;
  previousCreatedAt: string;
  currentScore: number | null;
  previousScore: number | null;
  currentFindings: DiffFindingInput[];
  previousFindings: DiffFindingInput[];
  currentPageUrls: string[];
}): ScanDiffResult {
  const currScope = new Set(params.currentPageUrls);
  const prevMap = new Map<string, DiffFindingInput>();
  for (const f of params.previousFindings) prevMap.set(buildFindingKey(f), f);

  const currMap = new Map<string, DiffFindingInput>();
  for (const f of params.currentFindings) currMap.set(buildFindingKey(f), f);

  const added: DiffFindingInput[] = [];
  const persisting: DiffFindingInput[] = [];
  const fixed: DiffFindingInput[] = [];
  const outOfScope: DiffFindingInput[] = [];

  for (const [key, f] of currMap) {
    if (prevMap.has(key)) persisting.push(f);
    else added.push(f);
  }

  for (const [key, f] of prevMap) {
    if (currMap.has(key)) continue;
    // Sayfa yeni taramanın kapsamı dışındaysa giderildi sayma
    if (f.pageUrl && currScope.size > 0 && !currScope.has(f.pageUrl)) {
      outOfScope.push(f);
    } else {
      fixed.push(f);
    }
  }

  const scoreDelta =
    params.currentScore !== null && params.previousScore !== null
      ? params.currentScore - params.previousScore
      : null;

  return {
    currentScanId: params.currentScanId,
    previousScanId: params.previousScanId,
    previousCreatedAt: params.previousCreatedAt,
    scoreDelta,
    added,
    persisting,
    fixed,
    outOfScope,
  };
}
