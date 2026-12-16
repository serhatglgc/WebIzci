import { Module } from '@nestjs/common';
import { DomainPermissionService } from './domain-permission.service';
import { ScansController } from './scans.controller';
import { ScansService } from './scans.service';

@Module({
  controllers: [ScansController],
  providers: [ScansService, DomainPermissionService],
})
export class ScansModule {}
