# Integration Recipes

This document provides practical examples of integrating the Unified Notification Hub with common scenarios and adjacent services.

## Table of Contents

1. [CI/CD Pipeline Integration](#cicd-pipeline-integration)
2. [Error Monitoring Integration](#error-monitoring-integration)
3. [User Preference Management](#user-preference-management)
4. [Multi-Tenant Setup](#multi-tenant-setup)
5. [Authentication & Authorization](#authentication--authorization)
6. [Analytics Integration](#analytics-integration)

## CI/CD Pipeline Integration

### GitHub Actions Example

```yaml
name: Deploy Notification

on:
  deployment_status:

jobs:
  notify:
    runs-on: ubuntu-latest
    steps:
      - name: Notify Deployment
        run: |
          curl -X POST ${{ secrets.NOTIFICATION_HUB_URL }}/notifications/notify \
            -H "Content-Type: application/json" \
            -d '{
              "templateId": "${{ secrets.DEPLOYMENT_TEMPLATE_ID }}",
              "channelType": "slack",
              "variables": {
                "environment": "${{ github.event.deployment.environment }}",
                "status": "${{ github.event.deployment_status.state }}",
                "commit": "${{ github.sha }}",
                "deployer": "${{ github.actor }}"
              }
            }'
```

### Jenkins Pipeline

```groovy
pipeline {
    agent any
    stages {
        stage('Deploy') {
            steps {
                // Deployment steps...
            }
        }
        stage('Notify') {
            steps {
                script {
                    def payload = [
                        templateId: env.DEPLOYMENT_TEMPLATE_ID,
                        channelType: 'slack',
                        variables: [
                            environment: env.ENVIRONMENT,
                            version: env.VERSION,
                            commit: env.GIT_COMMIT
                        ]
                    ]

                    httpRequest(
                        url: "${env.NOTIFICATION_HUB_URL}/notifications/notify",
                        httpMode: 'POST',
                        contentType: 'APPLICATION_JSON',
                        requestBody: groovy.json.JsonOutput.toJson(payload)
                    )
                }
            }
        }
    }
}
```

## Error Monitoring Integration

### Sentry Integration

```typescript
// sentry-notification-integration.ts
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  beforeSend(event, hint) {
    // Send critical errors to notification hub
    if (event.level === 'fatal' || event.level === 'error') {
      sendErrorNotification(event, hint);
    }
    return event;
  },
});

async function sendErrorNotification(event: Sentry.Event, hint: Sentry.EventHint) {
  try {
    await fetch(`${process.env.NOTIFICATION_HUB_URL}/notifications/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        templateId: process.env.ERROR_TEMPLATE_ID,
        channelType: 'slack',
        variables: {
          service: event.tags?.service || 'unknown',
          error: event.message || event.exception?.values?.[0]?.value,
          severity: event.level,
          timestamp: new Date().toISOString(),
          details: hint.originalException?.stack || '',
        },
      }),
    });
  } catch (error) {
    console.error('Failed to send error notification:', error);
  }
}
```

## User Preference Management

### Creating a User Preferences Service

```typescript
// user-preferences.service.ts
interface UserNotificationPreferences {
  userId: string;
  channels: {
    email: boolean;
    slack: boolean;
    sms: boolean;
  };
  categories: {
    marketing: boolean;
    transactional: boolean;
    alerts: boolean;
  };
}

class UserPreferencesService {
  async getUserPreferences(userId: string): Promise<UserNotificationPreferences> {
    // Fetch from your user database
  }

  async sendRespectingPreferences(
    userId: string,
    notification: {
      category: string;
      message: string;
      channels?: string[];
    },
  ) {
    const prefs = await this.getUserPreferences(userId);

    // Check if user wants this category
    if (!prefs.categories[notification.category]) {
      console.log(`User ${userId} has disabled ${notification.category} notifications`);
      return;
    }

    // Filter channels based on preferences
    const allowedChannels = notification.channels?.filter(
      (channel) => prefs.channels[channel],
    ) || [];

    if (allowedChannels.length === 0) {
      console.log(`User ${userId} has no enabled channels for this notification`);
      return;
    }

    // Send to notification hub
    for (const channelType of allowedChannels) {
      await fetch(`${process.env.NOTIFICATION_HUB_URL}/notifications/notify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelType,
          message: notification.message,
          metadata: { userId, category: notification.category },
        }),
      });
    }
  }
}
```

## Multi-Tenant Setup

### Tenant-Specific Channels

```typescript
// tenant-notification.service.ts
class TenantNotificationService {
  async sendToTenant(
    tenantId: string,
    notification: {
      message: string;
      channelType: string;
    },
  ) {
    // Fetch tenant-specific channel configuration
    const tenantChannel = await this.getTenantChannel(tenantId, notification.channelType);

    await fetch(`${process.env.NOTIFICATION_HUB_URL}/notifications/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channelId: tenantChannel.id,
        message: notification.message,
        metadata: { tenantId },
      }),
    });
  }

  private async getTenantChannel(tenantId: string, channelType: string) {
    // Query notification hub for channels with tenant tag
    const response = await fetch(
      `${process.env.NOTIFICATION_HUB_URL}/channels?tags=tenant:${tenantId},type:${channelType}`,
    );
    const channels = await response.json();

    if (channels.length === 0) {
      throw new Error(`No ${channelType} channel configured for tenant ${tenantId}`);
    }

    return channels[0];
  }
}
```

## Authentication & Authorization

### API Key Middleware (Future Enhancement)

```typescript
// api-key.middleware.ts
import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class ApiKeyMiddleware implements NestMiddleware {
  async use(req: Request, res: Response, next: NextFunction) {
    const apiKey = req.headers['x-api-key'];

    if (!apiKey) {
      throw new UnauthorizedException('API key required');
    }

    // Validate API key
    const isValid = await this.validateApiKey(apiKey as string);

    if (!isValid) {
      throw new UnauthorizedException('Invalid API key');
    }

    next();
  }

  private async validateApiKey(key: string): Promise<boolean> {
    // Implement your API key validation logic
    return true;
  }
}
```

## Analytics Integration

### Event-Based Analytics

```typescript
// analytics-event-handler.ts
import { EventBus } from './lib/events/event-bus';
import { NotificationEvent } from './lib/events/notification.events';

class AnalyticsEventHandler {
  constructor(private eventBus: EventBus) {
    this.setupHandlers();
  }

  private setupHandlers() {
    this.eventBus.on('notification.sent', async (event) => {
      await this.trackEvent('notification_sent', {
        channelType: event.data.channelType,
        deliveryTime: event.data.deliveryTimeMs,
        timestamp: event.timestamp,
      });
    });

    this.eventBus.on('notification.failed', async (event) => {
      await this.trackEvent('notification_failed', {
        channelType: event.data.channelType,
        error: event.data.error,
        willRetry: event.data.willRetry,
      });
    });

    this.eventBus.on('batch.completed', async (event) => {
      await this.trackEvent('batch_completed', {
        totalCount: event.data.totalCount,
        successCount: event.data.successCount,
        failedCount: event.data.failedCount,
        duration: event.data.durationMs,
      });
    });
  }

  private async trackEvent(eventName: string, properties: any) {
    // Send to your analytics service (e.g., Mixpanel, Amplitude, Segment)
    console.log(`Analytics Event: ${eventName}`, properties);
  }
}
```

## Best Practices

1. **Error Handling**: Always wrap notification calls in try-catch blocks
2. **Retries**: Use the async endpoint for non-critical notifications
3. **Rate Limiting**: Implement rate limiting on your application side
4. **Monitoring**: Subscribe to notification events for observability
5. **Testing**: Use templates for easier A/B testing of messages
6. **Security**: Never expose API keys in client-side code
7. **Failover**: Use channel groups for redundancy

## Common Patterns

### Fire-and-Forget Pattern

```typescript
// For non-critical notifications
await fetch(`${NOTIFICATION_HUB_URL}/notifications/notify/async`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(notification),
}).catch((error) => console.error('Notification failed:', error));
```

### Wait-for-Confirmation Pattern

```typescript
// For critical notifications
const response = await fetch(`${NOTIFICATION_HUB_URL}/notifications/notify`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(notification),
});

const result = await response.json();

if (!result.success) {
  throw new Error('Failed to send critical notification');
}
```

### Batch Pattern

```typescript
// For sending to multiple channels
const batch = await fetch(`${NOTIFICATION_HUB_URL}/batches`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    groupId: 'critical-alerts-group',
    templateId: 'error-alert',
    variables: errorData,
  }),
});

const batchResult = await batch.json();

// Poll for status
const status = await fetch(`${NOTIFICATION_HUB_URL}/batches/${batchResult.id}/status`);
```
