/**
 * Standardized interface for all notification channel adapters
 * This allows for easy extension and testing
 */

export interface NotificationPayload {
  title?: string;
  message: string;
  subject?: string; // For email
  metadata?: Record<string, any>;
}

export interface SendResult {
  success: boolean;
  messageId?: string; // External provider's message ID
  error?: string;
  metadata?: Record<string, any>;
  latencyMs?: number;
}

export interface ChannelConfig {
  [key: string]: any;
}

/**
 * Base interface that all channel adapters must implement
 */
export interface INotificationAdapter {
  /**
   * Send a notification through this channel
   */
  send(payload: NotificationPayload, config: ChannelConfig): Promise<SendResult>;

  /**
   * Validate that the configuration is correct for this channel
   */
  validateConfig(config: ChannelConfig): Promise<boolean>;

  /**
   * Get the channel type identifier
   */
  getChannelType(): string;

  /**
   * Optional: Test the connection/credentials
   */
  testConnection?(config: ChannelConfig): Promise<boolean>;
}

/**
 * Enhanced adapter with retry support
 */
export interface IRetryableAdapter extends INotificationAdapter {
  /**
   * Determine if an error is retryable
   */
  isRetryableError(error: any): boolean;

  /**
   * Get suggested retry delay in milliseconds
   */
  getRetryDelay(attemptNumber: number): number;
}

/**
 * Adapter with rate limiting support
 */
export interface IRateLimitedAdapter extends INotificationAdapter {
  /**
   * Check if we can send now or need to wait
   */
  canSend(config: ChannelConfig): Promise<boolean>;

  /**
   * Get time until next send is allowed (ms)
   */
  getNextAllowedSendTime(config: ChannelConfig): Promise<number>;
}
