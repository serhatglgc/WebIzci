import './env';
import { createPrismaClient } from '@webizci/db';
import type { ScanJobData } from '@webizci/shared';
import type { Job } from 'bullmq';
import { processScan } from './process-scan';

/**
 * Redis/BullMQ olmadan tek bir taramayı doğrudan çalıştırır (yerel geliştirme yedek modu).
 * Kullanım: node dist/run-single.js <scanId>
 */
async function main() {
  const scanId = process.argv[2];
  if (!scanId) {
    console.error('Kullanım: node dist/run-single.js <scanId>');
    process.exit(1);
  }

  const prisma = createPrismaClient();
  const fakeJob = {
    id: scanId,
    data: { scanId },
    updateProgress: async (data: object) => {
      process.stdout.write(`__WEBIZCI_EVENT__${JSON.stringify(data)}\n`);
    },
  } as unknown as Job<ScanJobData>;

  try {
    await processScan(fakeJob, prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
