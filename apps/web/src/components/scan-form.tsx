'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Search } from 'lucide-react';
import { SCAN_LIMITS } from '@webizci/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';

export function ScanForm() {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [maxPages, setMaxPages] = useState<number>(SCAN_LIMITS.maxPages.default);
  const [maxDepth, setMaxDepth] = useState<number>(SCAN_LIMITS.maxDepth.default);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const target = /^https?:\/\//i.test(url) ? url : `https://${url}`;
      const scan = await api.createScan({ url: target, maxPages, maxDepth });
      router.push(`/scans/${scan.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bir hata oluştu');
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="text"
          inputMode="url"
          required
          placeholder="https://ornek.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="h-11 text-base"
          aria-label="Web sitesi adresi"
        />
        <Button type="submit" size="lg" className="h-11" disabled={loading || !url}>
          {loading ? <Loader2 className="animate-spin" /> : <Search />}
          Denetimi Başlat
        </Button>
      </div>

      <div className="flex flex-wrap gap-6 text-sm text-muted-foreground">
        <label className="flex items-center gap-2">
          Maks. sayfa
          <Input
            type="number"
            min={SCAN_LIMITS.maxPages.min}
            max={SCAN_LIMITS.maxPages.max}
            value={maxPages}
            onChange={(e) => setMaxPages(Number(e.target.value))}
            className="h-8 w-20"
          />
        </label>
        <label className="flex items-center gap-2">
          Maks. derinlik
          <Input
            type="number"
            min={SCAN_LIMITS.maxDepth.min}
            max={SCAN_LIMITS.maxDepth.max}
            value={maxDepth}
            onChange={(e) => setMaxDepth(Number(e.target.value))}
            className="h-8 w-20"
          />
        </label>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
