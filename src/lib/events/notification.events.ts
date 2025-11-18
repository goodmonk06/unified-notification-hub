import { DomainEvent } from './event-bus';

export interface NotificationCreatedEvent extends DomainEvent {
  eventType: 'notification.created';
  aggregateId: string; // logId
  data: {
    channelId: string;
    channelType: string;
    templateId?: string;
    payload: any;
  };
}

export interface NotificationSentEvent extends DomainEvent {
  eventType: 'notification.sent';
  aggregateId: string; // logId
  data: {
    channelId: string;
    channelType: string;
    deliveryTimeMs: number;
  };
}

export interface NotificationFailedEvent extends DomainEvent {
  eventType: 'notification.failed';
  aggregateId: string; // logId
  data: {
    channelId: string;
    channelType: string;
    error: string;
    willRetry: boolean;
    attemptNumber: number;
  };
}

export interface NotificationRetriedEvent extends DomainEvent {
  eventType: 'notification.retried';
  aggregateId: string; // logId
  data: {
    channelId: string;
    attemptNumber: number;
    maxRetries: number;
  };
}

export interface TemplateRenderedEvent extends DomainEvent {
  eventType: 'template.rendered';
  aggregateId: string; // templateId
  data: {
    templateName: string;
    variables: Record<string, any>;
    outputLength: number;
  };
}

export interface ScheduleExecutedEvent extends DomainEvent {
  eventType: 'schedule.executed';
  aggregateId: string; // scheduleId
  data: {
    scheduleName: string;
    executionId: string;
    notificationsSent: number;
  };
}

export interface BatchCompletedEvent extends DomainEvent {
  eventType: 'batch.completed';
  aggregateId: string; // batchId
  data: {
    totalCount: number;
    successCount: number;
    failedCount: number;
    durationMs: number;
  };
}

export type NotificationEvent =
  | NotificationCreatedEvent
  | NotificationSentEvent
  | NotificationFailedEvent
  | NotificationRetriedEvent
  | TemplateRenderedEvent
  | ScheduleExecutedEvent
  | BatchCompletedEvent;
