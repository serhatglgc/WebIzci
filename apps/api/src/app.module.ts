import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { QueueModule } from './queue/queue.module';
import { ScansModule } from './scans/scans.module';

@Module({
  imports: [PrismaModule, QueueModule, ScansModule],
  controllers: [HealthController],
})
export class AppModule {}
