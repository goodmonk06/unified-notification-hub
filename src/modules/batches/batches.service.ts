import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateBatchDto } from './dto/create-batch.dto';
import { Logger } from '../../lib/logger';
import { MetricsService } from '../../lib/metrics';
import { EventBus } from '../../lib/events/event-bus';
import { BatchCompletedEvent } from '../../lib/events/notification.events';
import { TemplatesService } from '../templates/templates.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class BatchesService {
  private logger = Logger.create('BatchesService');

  constructor(
    private readonly prisma: PrismaService,
    private readonly metrics: MetricsService,
    private readonly eventBus: EventBus,
    private readonly templatesService: TemplatesService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(dto: CreateBatchDto) {
    this.logger.info('Creating notification batch', { name: dto.name });
    const startTime = Date.now();

    // Validate we have either groupId or channelIds
    if (!dto.groupId && (!dto.channelIds || dto.channelIds.length === 0)) {
      throw new BadRequestException('Either groupId or channelIds must be provided');
    }

    // Get channels
    let channels: any[] = [];
    if (dto.groupId) {
      const group = await this.prisma.channelGroup.findUnique({
        where: { id: dto.groupId },
        include: {
          members: {
            include: {
              channel: true,
            },
            orderBy: {
              priority: 'desc', // Higher priority first
            },
          },
        },
      });

      if (!group) {
        throw new NotFoundException(`Channel group ${dto.groupId} not found`);
      }

      channels = group.members
        .filter((m) => m.channel.isActive)
        .map((m) => m.channel);
    } else if (dto.channelIds) {
      channels = await this.prisma.notificationChannel.findMany({
        where: {
          id: { in: dto.channelIds },
          isActive: true,
        },
      });

      if (channels.length !== dto.channelIds.length) {
        const found = channels.map((c) => c.id);
        const missing = dto.channelIds.filter((id) => !found.includes(id));
        throw new NotFoundException(
          `Some channels not found or inactive: ${missing.join(', ')}`,
        );
      }
    }

    if (channels.length === 0) {
      throw new BadRequestException('No active channels found for batch');
    }

    // Create batch
    const batch = await this.prisma.notificationBatch.create({
      data: {
        name: dto.name,
        description: dto.description,
        groupId: dto.groupId,
        templateId: dto.templateId,
        status: 'pending',
        totalCount: channels.length,
      },
    });

    // Create batch items
    const batchItems = await Promise.all(
      channels.map((channel) =>
        this.prisma.notificationBatchItem.create({
          data: {
            batchId: batch.id,
            channelId: channel.id,
            status: 'pending',
          },
        }),
      ),
    );

    this.logger.info('Batch created', {
      batchId: batch.id,
      channelCount: channels.length,
    });

    // Start processing asynchronously
    this.processBatch(batch.id, dto).catch((error) => {
      this.logger.error('Error processing batch', error as Error, { batchId: batch.id });
    });

    return {
      ...batch,
      items: batchItems,
    };
  }

  private async processBatch(batchId: string, dto: CreateBatchDto) {
    const startTime = Date.now();

    try {
      // Update batch status
      await this.prisma.notificationBatch.update({
        where: { id: batchId },
        data: {
          status: 'processing',
          startedAt: new Date(),
        },
      });

      // Get all batch items
      const items = await this.prisma.notificationBatchItem.findMany({
        where: { batchId },
        include: { channel: true },
      });

      let successCount = 0;
      let failedCount = 0;

      // Process each channel
      for (const item of items) {
        try {
          // Send notification
          const result = await this.notificationsService.sendNotification({
            channelId: item.channelId,
            templateId: dto.templateId,
            title: dto.title,
            message: dto.message,
            metadata: {
              ...dto.metadata,
              batchId,
              batchItemId: item.id,
            },
          });

          // Update batch item
          await this.prisma.notificationBatchItem.update({
            where: { id: item.id },
            data: {
              status: result.success ? 'sent' : 'failed',
              logId: result.logId,
            },
          });

          if (result.success) {
            successCount++;
          } else {
            failedCount++;
          }
        } catch (error) {
          this.logger.error('Error sending to channel in batch', error as Error, {
            batchId,
            itemId: item.id,
            channelId: item.channelId,
          });

          await this.prisma.notificationBatchItem.update({
            where: { id: item.id },
            data: { status: 'failed' },
          });

          failedCount++;
        }
      }

      // Update batch with final status
      const finalStatus =
        failedCount === 0
          ? 'completed'
          : successCount === 0
            ? 'failed'
            : 'partial';

      await this.prisma.notificationBatch.update({
        where: { id: batchId },
        data: {
          status: finalStatus,
          successCount,
          failedCount,
          completedAt: new Date(),
        },
      });

      const duration = Date.now() - startTime;

      // Emit event
      const event: BatchCompletedEvent = {
        eventType: 'batch.completed',
        timestamp: new Date(),
        aggregateId: batchId,
        data: {
          totalCount: items.length,
          successCount,
          failedCount,
          durationMs: duration,
        },
      };
      this.eventBus.emitSync(event);

      this.metrics.incrementCounter('batch_completed', { status: finalStatus });
      this.metrics.recordHistogram('batch_duration_ms', duration);

      this.logger.info('Batch processing completed', {
        batchId,
        status: finalStatus,
        successCount,
        failedCount,
        durationMs: duration,
      });
    } catch (error) {
      this.logger.error('Fatal error processing batch', error as Error, { batchId });

      await this.prisma.notificationBatch.update({
        where: { id: batchId },
        data: {
          status: 'failed',
          completedAt: new Date(),
        },
      });
    }
  }

  async findAll(status?: string, groupId?: string) {
    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (groupId) {
      where.groupId = groupId;
    }

    return this.prisma.notificationBatch.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        group: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            items: true,
          },
        },
      },
    });
  }

  async findOne(id: string) {
    const batch = await this.prisma.notificationBatch.findUnique({
      where: { id },
      include: {
        group: true,
        items: {
          include: {
            channel: {
              select: {
                id: true,
                name: true,
                type: true,
              },
            },
            log: {
              select: {
                id: true,
                status: true,
                createdAt: true,
                deliveredAt: true,
              },
            },
          },
        },
      },
    });

    if (!batch) {
      throw new NotFoundException(`Batch with ID ${id} not found`);
    }

    return batch;
  }

  async getStatus(id: string) {
    const batch = await this.findOne(id);

    return {
      id: batch.id,
      name: batch.name,
      status: batch.status,
      totalCount: batch.totalCount,
      successCount: batch.successCount,
      failedCount: batch.failedCount,
      startedAt: batch.startedAt,
      completedAt: batch.completedAt,
      progress:
        batch.totalCount > 0
          ? ((batch.successCount + batch.failedCount) / batch.totalCount) * 100
          : 0,
      items: batch.items.map((item) => ({
        id: item.id,
        channel: item.channel,
        status: item.status,
        logId: item.logId,
      })),
    };
  }
}
