import { Module } from '@nestjs/common';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ChannelsModule } from './modules/channels/channels.module';

@Module({
  imports: [NotificationsModule, ChannelsModule],
})
export class AppModule {}
