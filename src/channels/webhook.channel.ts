import { Injectable } from '@nestjs/common';
import { INotificationChannel, NotificationPayload, SendResult } from './channel.interface';

@Injectable()
export class WebhookChannel implements INotificationChannel {
  async send(payload: NotificationPayload, config: Record<string, any>): Promise<SendResult> {
    // ダミー実装: 実際はfetchやaxiosで任意のWebhook URLへPOST
    console.log('[WebhookChannel] Sending webhook:', {
      url: config.url,
      method: config.method || 'POST',
      payload: payload,
    });

    // 実装例:
    // const response = await fetch(config.url, {
    //   method: config.method || 'POST',
    //   headers: {
    //     'Content-Type': 'application/json',
    //     ...config.headers,
    //   },
    //   body: JSON.stringify(payload),
    // });

    return {
      success: true,
      metadata: {
        url: config.url,
        sentAt: new Date().toISOString(),
      },
    };
  }
}
