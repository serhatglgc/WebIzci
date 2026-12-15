import { spawn, type ChildProcess } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { createConnection } from 'node:net';
import { resolve } from 'node:path';
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { SCAN_QUEUE, ScanJobData, ScanProgressEvent } from '@webizci/shared';
import { Queue, QueueEvents } from 'bullmq';
import { Observable } from 'rxjs';
import { env } from '../env';

const EVENT_PREFIX = '__WEBIZCI_EVENT__';

function probeTcp(host: string, port: number, timeoutMs = 400): Promise<boolean> {
  return new Promise((done) => {
    const socket = createConnection({ host, port });
    const finish = (ok: boolean) => {
      socket.destroy();
      done(ok);
    };
    socket.setTimeout(timeoutMs, () => finish(false));
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
  });
}

/**
 * BullMQ kuyruğu ile iletişim.
 * Redis erişilebilirse BullMQ kullanır; Redis kapalıysa (ör. Docker henüz açılmadıysa)
 * worker'ı doğrudan alt süreç (run-single.js) olarak çalıştırıp SSE olaylarını canlı aktarır.
 */
@Injectable()
export class ScanQueueService implements OnModuleDestroy {
  private readonly logger = new Logger(ScanQueueService.name);
  private queue: Queue<ScanJobData> | null = null;
  private events: QueueEvents | null = null;
  private readonly localEmitter = new EventEmitter();
  private readonly localProcs = new Map<string, ChildProcess>();

  constructor() {
    this.localEmitter.setMaxListeners(0);
  }

  private ensureBullMq() {
    if (!this.queue) {
      this.queue = new Queue<ScanJobData>(SCAN_QUEUE, { connection: env.redis });
    }
    if (!this.events) {
      this.events = new QueueEvents(SCAN_QUEUE, { connection: env.redis });
      this.events.setMaxListeners(0);
      this.events.on('error', (err) => this.logger.warn(`QueueEvents: ${err.message}`));
    }
  }

  async enqueue(scanId: string) {
    const redisUp = await probeTcp(env.redis.host, env.redis.port);
    if (redisUp) {
      this.ensureBullMq();
      await this.queue!.add(
        'scan',
        { scanId },
        { jobId: scanId, removeOnComplete: 100, removeOnFail: 100, attempts: 1 },
      );
      return;
    }

    // Redis kapalı: yerel doğrudan işçi modu
    this.logger.log(`Redis kapalı — tarama yerel işçi ile başlatılıyor: ${scanId}`);
    const scriptPath = resolve(__dirname, '../../../../apps/worker/dist/run-single.js');
    const child = spawn(process.execPath, [scriptPath, scanId], {
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    this.localProcs.set(scanId, child);

    let buffer = '';
    child.stdout?.on('data', (chunk: Buffer) => {
      buffer += chunk.toString('utf-8');
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.startsWith(EVENT_PREFIX)) continue;
        try {
          const ev = JSON.parse(line.slice(EVENT_PREFIX.length)) as ScanProgressEvent;
          this.localEmitter.emit(scanId, ev);
        } catch {
          // bozuk JSON satırını atla
        }
      }
    });

    child.stderr?.on('data', (chunk: Buffer) => {
      this.logger.warn(`[worker:${scanId}] ${chunk.toString('utf-8').trim()}`);
    });

    child.once('exit', (code) => {
      this.localProcs.delete(scanId);
      if (code === 0) {
        this.localEmitter.emit(scanId, { type: 'done', status: 'COMPLETED' } satisfies ScanProgressEvent);
      } else {
        this.localEmitter.emit(scanId, {
          type: 'done',
          status: 'FAILED',
          error: `Yerel işçi çıkış kodu: ${code}`,
        } satisfies ScanProgressEvent);
      }
    });
  }

  /** Kuyrukta bekleyen veya yerel çalışan bir tarama işini durdurur */
  async cancel(scanId: string) {
    const proc = this.localProcs.get(scanId);
    if (proc) {
      proc.kill();
      this.localProcs.delete(scanId);
    }
    if (this.queue) {
      const job = await this.queue.getJob(scanId).catch(() => null);
      if (job) {
        const state = await job.getState();
        if (state === 'waiting' || state === 'delayed') {
          await job.remove();
        }
      }
    }
  }

  /** Belirli bir taramanın canlı ilerleme olaylarını yayınlar */
  progress$(scanId: string): Observable<ScanProgressEvent> {
    return new Observable<ScanProgressEvent>((subscriber) => {
      const onLocal = (ev: ScanProgressEvent) => {
        subscriber.next(ev);
        if (ev.type === 'done') subscriber.complete();
      };
      this.localEmitter.on(scanId, onLocal);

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

      this.events?.on('progress', onProgress);
      this.events?.on('completed', onCompleted);
      this.events?.on('failed', onFailed);

      return () => {
        this.localEmitter.off(scanId, onLocal);
        this.events?.off('progress', onProgress);
        this.events?.off('completed', onCompleted);
        this.events?.off('failed', onFailed);
      };
    });
  }

  async onModuleDestroy() {
    for (const proc of this.localProcs.values()) proc.kill();
    this.localProcs.clear();
    await Promise.allSettled([this.events?.close(), this.queue?.close()]);
  }
}
