import { Module } from '@nestjs/common';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ChannelsModule } from './modules/channels/channels.module';
import { TemplatesModule } from './modules/templates/templates.module';
import { BatchesModule } from './modules/batches/batches.module';

@Module({
  imports: [NotificationsModule, ChannelsModule, TemplatesModule, BatchesModule],
})
export class AppModule {}
