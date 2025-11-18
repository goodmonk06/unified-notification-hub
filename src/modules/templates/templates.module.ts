import { Module } from '@nestjs/common';
import { TemplatesController } from './templates.controller';
import { TemplatesService } from './templates.service';
import { PrismaService } from '../../database/prisma.service';
import { MetricsService } from '../../lib/metrics';
import { EventBus } from '../../lib/events/event-bus';

@Module({
  controllers: [TemplatesController],
  providers: [TemplatesService, PrismaService, MetricsService, EventBus],
  exports: [TemplatesService],
})
export class TemplatesModule {}
