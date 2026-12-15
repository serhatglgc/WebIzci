import { Badge } from '@/components/ui/badge';
import type { ScanStatus, Severity } from '@webizci/shared';

const STATUS: Record<
  ScanStatus,
  { label: string; variant: 'secondary' | 'info' | 'success' | 'destructive' | 'outline' }
> = {
  QUEUED: { label: 'Sırada', variant: 'secondary' },
  RUNNING: { label: 'Taranıyor', variant: 'info' },
  COMPLETED: { label: 'Tamamlandı', variant: 'success' },
  FAILED: { label: 'Başarısız', variant: 'destructive' },
  CANCELLED: { label: 'İptal', variant: 'outline' },
};

export function StatusBadge({ status }: { status: ScanStatus }) {
  const s = STATUS[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

const SEVERITY: Record<
  Severity,
  { label: string; variant: 'destructive' | 'warning' | 'info' | 'secondary' | 'outline' }
> = {
  CRITICAL: { label: 'Kritik', variant: 'destructive' },
  HIGH: { label: 'Yüksek', variant: 'destructive' },
  MEDIUM: { label: 'Orta', variant: 'warning' },
  LOW: { label: 'Düşük', variant: 'info' },
  INFO: { label: 'Bilgi', variant: 'secondary' },
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const s = SEVERITY[severity];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

export function HttpBadge({ code, error }: { code: number | null; error: string | null }) {
  if (error) return <Badge variant="destructive">Hata</Badge>;
  if (code === null) return <Badge variant="outline">—</Badge>;
  const variant = code >= 400 ? 'destructive' : code >= 300 ? 'warning' : 'success';
  return <Badge variant={variant}>{code}</Badge>;
}
