import { Injectable } from '@nestjs/common';
import { INotificationChannel, NotificationPayload, SendResult } from './channel.interface';

@Injectable()
export class SlackChannel implements INotificationChannel {
  async send(payload: NotificationPayload, config: Record<string, any>): Promise<SendResult> {
    // ダミー実装: 実際は@slack/web-apiやWebhook URLを使用
    console.log('[SlackChannel] Sending Slack message:', {
      channel: config.channel || '#general',
      webhookUrl: config.webhookUrl,
      text: payload.message,
    });

    // 実装例:
    // const response = await fetch(config.webhookUrl, {
    //   method: 'POST',
    //   body: JSON.stringify({ text: payload.message }),
    // });

    return {
      success: true,
      metadata: {
        channel: config.channel,
        sentAt: new Date().toISOString(),
      },
    };
  }
}
