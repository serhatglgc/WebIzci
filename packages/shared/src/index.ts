/**
 * API, işçi (worker) ve web paneli arasında paylaşılan tipler.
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

export interface FindingSummary {
  id: string;
  category: FindingCategory;
  severity: Severity;
  title: string;
  description: string;
  recommendation: string | null;
  pageUrl: string | null;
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
}

/** SSE ile panele gönderilen canlı ilerleme olayları */
export type ScanProgressEvent =
  | { type: 'status'; status: ScanStatus; message?: string }
  | { type: 'page'; page: PageSummary; pagesScanned: number; pagesFound: number }
  | { type: 'finding'; finding: FindingSummary }
  | { type: 'log'; level: 'info' | 'warn' | 'error'; message: string }
  | { type: 'done'; status: ScanStatus; error?: string | null };
