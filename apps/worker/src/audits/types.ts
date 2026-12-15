import type { EvidenceType, FindingCategory, Severity } from '@webizci/db';

export interface AuditEvidence {
  type: EvidenceType;
  path?: string;
  data?: Record<string, unknown>;
}

export interface AuditFinding {
  category: FindingCategory;
  severity: Severity;
  title: string;
  description: string;
  recommendation: string;
  selector?: string;
  evidence?: AuditEvidence[];
}
