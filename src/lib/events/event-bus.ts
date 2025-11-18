import { Injectable } from '@nestjs/common';
import { Logger } from '../logger';

export interface DomainEvent {
  eventType: string;
  timestamp: Date;
  aggregateId: string;
  data: any;
  metadata?: Record<string, any>;
}

export type EventHandler<T extends DomainEvent = DomainEvent> = (event: T) => void | Promise<void>;

@Injectable()
export class EventBus {
  private handlers: Map<string, EventHandler[]> = new Map();
  private logger = Logger.create('EventBus');

  /**
   * Register an event handler for a specific event type
   */
  on<T extends DomainEvent = DomainEvent>(eventType: string, handler: EventHandler<T>): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }
    this.handlers.get(eventType)!.push(handler as EventHandler);
    this.logger.debug(`Handler registered for event: ${eventType}`);
  }

  /**
   * Unregister an event handler
   */
  off(eventType: string, handler: EventHandler): void {
    const handlers = this.handlers.get(eventType);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
        this.logger.debug(`Handler unregistered for event: ${eventType}`);
      }
    }
  }

  /**
   * Emit an event to all registered handlers
   */
  async emit(event: DomainEvent): Promise<void> {
    const handlers = this.handlers.get(event.eventType) || [];

    this.logger.debug(`Emitting event: ${event.eventType}`, {
      aggregateId: event.aggregateId,
      handlerCount: handlers.length,
    });

    // Execute all handlers in parallel
    const promises = handlers.map(async (handler) => {
      try {
        await handler(event);
      } catch (error) {
        this.logger.error(`Error in event handler for ${event.eventType}`, error as Error, {
          aggregateId: event.aggregateId,
        });
        // Don't throw - we want other handlers to continue
      }
    });

    await Promise.all(promises);
  }

  /**
   * Emit an event synchronously (fire and forget)
   */
  emitSync(event: DomainEvent): void {
    this.emit(event).catch((error) => {
      this.logger.error('Error emitting event', error as Error, {
        eventType: event.eventType,
      });
    });
  }

  /**
   * Get all registered event types
   */
  getEventTypes(): string[] {
    return Array.from(this.handlers.keys());
  }

  /**
   * Clear all handlers (useful for testing)
   */
  clear(): void {
    this.handlers.clear();
    this.logger.debug('All event handlers cleared');
  }
}
