import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@webizci/db';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `PostgreSQL bağlantısı henüz kurulamadı (Docker/DB başlatılınca otomatik bağlanacak): ${msg.split('\n')[0]}`,
      );
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
