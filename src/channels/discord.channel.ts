import { Injectable } from '@nestjs/common';
import { INotificationChannel, NotificationPayload, SendResult } from './channel.interface';

@Injectable()
export class DiscordChannel implements INotificationChannel {
  async send(payload: NotificationPayload, config: Record<string, any>): Promise<SendResult> {
    // ダミー実装: 実際はDiscord Webhook URLを使用
    console.log('[DiscordChannel] Sending Discord message:', {
      webhookUrl: config.webhookUrl,
      content: payload.message,
    });

    // 実装例:
    // const response = await fetch(config.webhookUrl, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ content: payload.message }),
    // });

    return {
      success: true,
      metadata: {
        sentAt: new Date().toISOString(),
      },
    };
  }
}
