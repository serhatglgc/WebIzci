import type { ScanDetail, ScanDiffResult, ScanSummary } from '@webizci/shared';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    cache: 'no-store',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const msg = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    throw new Error(msg ?? `İstek başarısız (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  createScan: (input: { url: string; maxPages?: number; maxDepth?: number }) =>
    request<ScanSummary>('/scans', { method: 'POST', body: JSON.stringify(input) }),
  listScans: () => request<ScanSummary[]>('/scans'),
  getScan: (id: string) => request<ScanDetail>(`/scans/${id}`),
  cancelScan: (id: string) => request<ScanSummary>(`/scans/${id}/cancel`, { method: 'POST' }),
  getScanDiff: (id: string) => request<ScanDiffResult | null>(`/scans/${id}/diff`),
  eventsUrl: (id: string) => `${API_URL}/scans/${id}/events`,
  reportUrl: (id: string) => `${API_URL}/scans/${id}/report.pdf`,
  evidenceUrl: (scanId: string, evidenceId: string) =>
    `${API_URL}/scans/${scanId}/evidence/${evidenceId}`,
};
