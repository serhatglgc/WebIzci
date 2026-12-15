import { Body, Controller, Get, MessageEvent, Param, Post, Sse } from '@nestjs/common';
import type { ScanProgressEvent } from '@webizci/shared';
import { from, interval, map, merge, Observable, of, switchMap, takeWhile } from 'rxjs';
import { ScanQueueService } from '../queue/scan-queue.service';
import { CreateScanDto } from './dto/create-scan.dto';
import { ScansService } from './scans.service';

const FINISHED = new Set(['COMPLETED', 'FAILED', 'CANCELLED']);

@Controller('scans')
export class ScansController {
  constructor(
    private readonly scans: ScansService,
    private readonly queue: ScanQueueService,
  ) {}

  @Post()
  create(@Body() dto: CreateScanDto) {
    return this.scans.create(dto);
  }

  @Get()
  list() {
    return this.scans.list();
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.scans.get(id);
  }

  /** Canlı ilerleme akışı (Server-Sent Events) */
  @Sse(':id/events')
  events(@Param('id') id: string): Observable<MessageEvent> {
    return from(this.scans.getStatus(id)).pipe(
      switchMap((scan) => {
        if (FINISHED.has(scan.status)) {
          return of<ScanProgressEvent>({ type: 'done', status: scan.status, error: scan.error });
        }
        // 10 sn'de bir durum kontrolü: hem bağlantıyı canlı tutar hem de
        // abonelikten önce biten taramaları yakalar (yarış durumu)
        const heartbeat = interval(10_000).pipe(
          switchMap(() => this.scans.getStatus(id)),
          map(
            (s): ScanProgressEvent =>
              FINISHED.has(s.status)
                ? { type: 'done', status: s.status, error: s.error }
                : { type: 'status', status: s.status },
          ),
        );
        return merge(this.queue.progress$(id), heartbeat).pipe(
          takeWhile((e) => e.type !== 'done', true),
        );
      }),
      map((data) => ({ data }) as MessageEvent),
    );
  }
}
