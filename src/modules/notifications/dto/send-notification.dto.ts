export class SendNotificationDto {
  channelType?: string; // email, slack, discord, line, webhook
  channelId?: string;   // DBに登録済みのチャネルIDで指定する場合
  title?: string;
  message: string;
  metadata?: Record<string, any>;
}
