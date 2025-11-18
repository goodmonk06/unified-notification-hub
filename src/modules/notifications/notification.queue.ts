import { Injectable, OnModuleInit } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import { ConfigService } from '../../config/config.service';
import { NotificationsService } from './notifications.service';
import { SendNotificationDto } from './dto/send-notification.dto';

@Injectable()
export class NotificationQueue implements OnModuleInit {
  private queue: Queue;
  private worker: Worker;

  constructor(
    private readonly configService: ConfigService,
    private readonly notificationsService: NotificationsService,
  ) {
    const connection = {
      host: this.configService.redisHost,
      port: this.configService.redisPort,
    };

    this.queue = new Queue('notifications', { connection });

    this.worker = new Worker(
      'notifications',
      async (job) => {
        console.log(`[NotificationQueue] Processing job ${job.id}`);
        const dto: SendNotificationDto = job.data;
        return await this.notificationsService.sendNotification(dto);
      },
      { connection }
    );

    this.worker.on('completed', (job) => {
      console.log(`[NotificationQueue] Job ${job.id} completed`);
    });

    this.worker.on('failed', (job, err) => {
      console.error(`[NotificationQueue] Job ${job?.id} failed:`, err.message);
    });
  }

  async onModuleInit() {
    console.log('[NotificationQueue] Queue and worker initialized');
  }

  async addNotificationJob(dto: SendNotificationDto) {
    const job = await this.queue.add('send-notification', dto);
    return { jobId: job.id };
  }

  async getJobStatus(jobId: string) {
    const job = await this.queue.getJob(jobId);
    if (!job) {
      return { found: false };
    }

    const state = await job.getState();
    return {
      found: true,
      id: job.id,
      state,
      progress: job.progress,
      returnvalue: job.returnvalue,
    };
  }
}
