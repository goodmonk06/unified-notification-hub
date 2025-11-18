import { Module, forwardRef } from '@nestjs/common';
import { BatchesController } from './batches.controller';
import { BatchesService } from './batches.service';
import { PrismaService } from '../../database/prisma.service';
import { MetricsService } from '../../lib/metrics';
import { EventBus } from '../../lib/events/event-bus';
import { TemplatesModule } from '../templates/templates.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [TemplatesModule, forwardRef(() => NotificationsModule)],
  controllers: [BatchesController],
  providers: [BatchesService, PrismaService, MetricsService, EventBus],
  exports: [BatchesService],
})
export class BatchesModule {}
