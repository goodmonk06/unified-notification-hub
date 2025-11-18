import { Controller, Post, Get, Body, Query, Param } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationQueue } from './notification.queue';
import { SendNotificationDto } from './dto/send-notification.dto';

@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly notificationQueue: NotificationQueue,
  ) {}

  @Post('notify')
  async sendNotification(@Body() dto: SendNotificationDto) {
    return this.notificationsService.sendNotification(dto);
  }

  @Post('notify/async')
  async sendNotificationAsync(@Body() dto: SendNotificationDto) {
    return this.notificationQueue.addNotificationJob(dto);
  }

  @Get('jobs/:jobId')
  async getJobStatus(@Param('jobId') jobId: string) {
    return this.notificationQueue.getJobStatus(jobId);
  }

  @Get('logs')
  async getLogs(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const parsedLimit = limit ? parseInt(limit, 10) : 50;
    const parsedOffset = offset ? parseInt(offset, 10) : 0;
    return this.notificationsService.getLogs(parsedLimit, parsedOffset);
  }
}
