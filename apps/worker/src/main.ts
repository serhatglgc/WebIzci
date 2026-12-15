import { env } from './env';
import { createPrismaClient } from '@webizci/db';
import { SCAN_QUEUE, type ScanJobData } from '@webizci/shared';
import { Worker } from 'bullmq';
import { processScan } from './process-scan';

const prisma = createPrismaClient();

const worker = new Worker<ScanJobData>(SCAN_QUEUE, (job) => processScan(job, prisma), {
  connection: env.redis,
  concurrency: env.concurrency,
});

worker.on('ready', () => console.log(`[worker] hazır — eşzamanlılık: ${env.concurrency}`));
worker.on('completed', (job) => console.log(`[worker] tamamlandı: ${job.id}`));
worker.on('failed', (job, err) => console.error(`[worker] başarısız: ${job?.id} — ${err.message}`));
worker.on('error', (err) => console.error('[worker] hata:', err.message));

async function shutdown() {
  console.log('[worker] kapatılıyor...');
  await worker.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
