import { Badge } from '@/components/ui/badge';
import type { ScanStatus, Severity } from '@webizci/shared';

const STATUS: Record<
  ScanStatus,
  { label: string; variant: 'secondary' | 'info' | 'success' | 'destructive' | 'outline' }
> = {
  QUEUED: { label: 'Sırada', variant: 'secondary' },
  RUNNING: { label: 'Denetleniyor', variant: 'info' },
  COMPLETED: { label: 'Tamamlandı', variant: 'success' },
  FAILED: { label: 'Başarısız', variant: 'destructive' },
  CANCELLED: { label: 'İptal Edildi', variant: 'outline' },
};

export function StatusBadge({ status }: { status: ScanStatus }) {
  const s = STATUS[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

const SEVERITY: Record<
  Severity,
  { label: string; dot: string; variant: 'destructive' | 'warning' | 'info' | 'secondary' | 'outline' }
> = {
  CRITICAL: { label: 'Kritik', dot: 'bg-rose-400', variant: 'destructive' },
  HIGH: { label: 'Yüksek', dot: 'bg-orange-400', variant: 'destructive' },
  MEDIUM: { label: 'Orta', dot: 'bg-amber-400', variant: 'warning' },
  LOW: { label: 'Düşük', dot: 'bg-sky-400', variant: 'info' },
  INFO: { label: 'Bilgi', dot: 'bg-slate-400', variant: 'secondary' },
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const s = SEVERITY[severity];
  return (
    <Badge variant={s.variant}>
      <span className={`size-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </Badge>
  );
}

export function HttpBadge({ code, error }: { code: number | null; error: string | null }) {
  if (error) return <Badge variant="destructive">Hata</Badge>;
  if (code === null) return <Badge variant="outline">—</Badge>;
  const variant = code >= 400 ? 'destructive' : code >= 300 ? 'warning' : 'success';
  return (
    <Badge variant={variant} className="font-mono">
      {code}
    </Badge>
  );
}
