import { Module } from '@nestjs/common';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { NotificationQueue } from './notification.queue';
import { PrismaService } from '../../database/prisma.service';
import { ConfigService } from '../../config/config.service';
import { ChannelFactory } from '../../channels/channel.factory';
import { EmailChannel } from '../../channels/email.channel';
import { SlackChannel } from '../../channels/slack.channel';
import { DiscordChannel } from '../../channels/discord.channel';
import { LineChannel } from '../../channels/line.channel';
import { WebhookChannel } from '../../channels/webhook.channel';

@Module({
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    NotificationQueue,
    PrismaService,
    ConfigService,
    ChannelFactory,
    EmailChannel,
    SlackChannel,
    DiscordChannel,
    LineChannel,
    WebhookChannel,
  ],
})
export class NotificationsModule {}
