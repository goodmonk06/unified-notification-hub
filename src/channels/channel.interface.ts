export interface NotificationPayload {
  title?: string;
  message: string;
  metadata?: Record<string, any>;
}

export interface SendResult {
  success: boolean;
  error?: string;
  metadata?: Record<string, any>;
}

export interface INotificationChannel {
  send(payload: NotificationPayload, config: Record<string, any>): Promise<SendResult>;
}

export enum ChannelType {
  EMAIL = 'email',
  SLACK = 'slack',
  DISCORD = 'discord',
  LINE = 'line',
  WEBHOOK = 'webhook',
}
