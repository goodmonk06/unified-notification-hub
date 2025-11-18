import { Injectable } from '@nestjs/common';
import { INotificationChannel, NotificationPayload, SendResult } from './channel.interface';

@Injectable()
export class EmailChannel implements INotificationChannel {
  async send(payload: NotificationPayload, config: Record<string, any>): Promise<SendResult> {
    // ダミー実装: 実際はnodemailerやSendGridなどを使用
    console.log('[EmailChannel] Sending email:', {
      to: config.to,
      from: config.from || 'noreply@example.com',
      subject: payload.title || 'Notification',
      body: payload.message,
    });

    // 実装例:
    // const transporter = nodemailer.createTransport({...});
    // await transporter.sendMail({...});

    return {
      success: true,
      metadata: {
        to: config.to,
        sentAt: new Date().toISOString(),
      },
    };
  }
}
