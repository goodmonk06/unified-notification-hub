import { Injectable, LoggerService, Scope } from '@nestjs/common';

export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
}

interface LogContext {
  [key: string]: any;
}

@Injectable({ scope: Scope.TRANSIENT })
export class Logger implements LoggerService {
  private context?: string;
  private correlationId?: string;

  setContext(context: string): this {
    this.context = context;
    return this;
  }

  setCorrelationId(id: string): this {
    this.correlationId = id;
    return this;
  }

  private formatMessage(level: LogLevel, message: string, context?: LogContext): string {
    const timestamp = new Date().toISOString();
    const ctx = this.context || 'App';
    const correlationPart = this.correlationId ? ` [${this.correlationId}]` : '';

    const baseLog = {
      timestamp,
      level,
      context: ctx,
      correlationId: this.correlationId,
      message,
      ...context,
    };

    // In production, you'd use a structured logger like Winston or Pino
    // For now, we'll use console with JSON formatting
    return JSON.stringify(baseLog);
  }

  log(message: string, context?: LogContext): void {
    console.log(this.formatMessage(LogLevel.INFO, message, context));
  }

  info(message: string, context?: LogContext): void {
    console.log(this.formatMessage(LogLevel.INFO, message, context));
  }

  debug(message: string, context?: LogContext): void {
    console.debug(this.formatMessage(LogLevel.DEBUG, message, context));
  }

  warn(message: string, context?: LogContext): void {
    console.warn(this.formatMessage(LogLevel.WARN, message, context));
  }

  error(message: string, error?: Error, context?: LogContext): void {
    const errorContext = error
      ? {
          ...context,
          error: {
            message: error.message,
            stack: error.stack,
            name: error.name,
          },
        }
      : context;

    console.error(this.formatMessage(LogLevel.ERROR, message, errorContext));
  }

  // Additional helper methods
  logWithDuration(message: string, startTime: number, context?: LogContext): void {
    const duration = Date.now() - startTime;
    this.info(message, { ...context, durationMs: duration });
  }

  static create(context?: string): Logger {
    const logger = new Logger();
    if (context) {
      logger.setContext(context);
    }
    return logger;
  }
}
