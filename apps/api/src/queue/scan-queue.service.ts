import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { SCAN_QUEUE, ScanJobData, ScanProgressEvent } from '@webizci/shared';
import { Queue, QueueEvents } from 'bullmq';
import { Observable } from 'rxjs';
import { env } from '../env';

/**
 * BullMQ kuyruğu ile iletişim.
 * İşçi (worker) job.updateProgress(event) çağırır; API bunu QueueEvents
 * üzerinden dinleyip SSE akışına aktarır.
 */
@Injectable()
export class ScanQueueService implements OnModuleDestroy {
  private readonly logger = new Logger(ScanQueueService.name);
  private readonly queue = new Queue<ScanJobData>(SCAN_QUEUE, { connection: env.redis });
  private readonly events = new QueueEvents(SCAN_QUEUE, { connection: env.redis });

  constructor() {
    this.events.setMaxListeners(0);
    this.events.on('error', (err) => this.logger.error(`QueueEvents hatası: ${err.message}`));
  }

  async enqueue(scanId: string) {
    await this.queue.add(
      'scan',
      { scanId },
      { jobId: scanId, removeOnComplete: 100, removeOnFail: 100, attempts: 1 },
    );
  }

  /** Kuyrukta bekleyen bir tarama işini kaldırır */
  async cancel(scanId: string) {
    const job = await this.queue.getJob(scanId);
    if (!job) return;
    const state = await job.getState();
    if (state === 'waiting' || state === 'delayed') {
      await job.remove();
    }
  }

  /** Belirli bir taramanın canlı ilerleme olaylarını yayınlar */
  progress$(scanId: string): Observable<ScanProgressEvent> {
    return new Observable<ScanProgressEvent>((subscriber) => {
      const onProgress = ({ jobId, data }: { jobId: string; data: unknown }) => {
        if (jobId === scanId && data && typeof data === 'object') {
          subscriber.next(data as ScanProgressEvent);
        }
      };
      const onCompleted = ({ jobId }: { jobId: string }) => {
        if (jobId !== scanId) return;
        subscriber.next({ type: 'done', status: 'COMPLETED' });
        subscriber.complete();
      };
      const onFailed = ({ jobId, failedReason }: { jobId: string; failedReason: string }) => {
        if (jobId !== scanId) return;
        subscriber.next({ type: 'done', status: 'FAILED', error: failedReason });
        subscriber.complete();
      };

      this.events.on('progress', onProgress);
      this.events.on('completed', onCompleted);
      this.events.on('failed', onFailed);

      return () => {
        this.events.off('progress', onProgress);
        this.events.off('completed', onCompleted);
        this.events.off('failed', onFailed);
      };
    });
  }

  async onModuleDestroy() {
    await Promise.allSettled([this.events.close(), this.queue.close()]);
  }
}
