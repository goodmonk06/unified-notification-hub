import { Injectable } from '@nestjs/common';
import { INotificationChannel, NotificationPayload, SendResult } from './channel.interface';

@Injectable()
export class LineChannel implements INotificationChannel {
  async send(payload: NotificationPayload, config: Record<string, any>): Promise<SendResult> {
    // ダミー実装: 実際はLINE Notify APIを使用
    console.log('[LineChannel] Sending LINE Notify:', {
      token: config.token ? '***' : undefined,
      message: payload.message,
    });

    // 実装例:
    // const response = await fetch('https://notify-api.line.me/api/notify', {
    //   method: 'POST',
    //   headers: {
    //     'Authorization': `Bearer ${config.token}`,
    //     'Content-Type': 'application/x-www-form-urlencoded',
    //   },
    //   body: new URLSearchParams({ message: payload.message }),
    // });

    return {
      success: true,
      metadata: {
        sentAt: new Date().toISOString(),
      },
    };
  }
}
