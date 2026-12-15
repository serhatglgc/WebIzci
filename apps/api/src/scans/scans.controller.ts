import { createReadStream } from 'node:fs';
import {
  Body,
  Controller,
  Get,
  MessageEvent,
  Param,
  Post,
  Query,
  Res,
  Sse,
  StreamableFile,
} from '@nestjs/common';
import type { ScanProgressEvent } from '@webizci/shared';
import type { Response } from 'express';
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

  @Post(':id/cancel')
  cancel(@Param('id') id: string) {
    return this.scans.cancel(id);
  }

  /** Aynı sitenin önceki taramasıyla sürüm karşılaştırması (Görev 50) */
  @Get(':id/diff')
  diff(@Param('id') id: string, @Query('against') against?: string) {
    return this.scans.getDiff(id, against);
  }

  /** Üretilen PDF raporunu indirir */
  @Get(':id/report.pdf')
  async downloadReport(
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const filePath = await this.scans.getReportPath(id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="webizci-rapor-${id}.pdf"`,
    });
    return new StreamableFile(createReadStream(filePath));
  }

  /** Ekran görüntüsü (PNG) veya ajan eylem izi (JSON) kanıt dosyasını sunar */
  @Get(':id/evidence/:evidenceId')
  async getEvidenceFile(
    @Param('id') id: string,
    @Param('evidenceId') evidenceId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const file = await this.scans.getEvidenceFile(id, evidenceId);
    const contentType =
      file.type === 'SCREENSHOT' ? 'image/png' : 'application/json; charset=utf-8';
    res.set({ 'Content-Type': contentType });
    return new StreamableFile(createReadStream(file.path));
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
