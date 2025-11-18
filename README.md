# Unified Notification Hub

A production-ready, multi-channel notification service built with NestJS. Send notifications across email, Slack, Discord, LINE Notify, and custom webhooks through a unified API with built-in queueing, logging, and channel management.

## Overview

The Unified Notification Hub provides a centralized platform for managing and dispatching notifications across multiple channels. It abstracts away the complexity of individual notification providers while offering flexibility, reliability, and observability.

**Key Features:**
- 🔌 Multi-channel support (Email, Slack, Discord, LINE Notify, Webhooks)
- 🎯 Channel-based configuration stored in PostgreSQL
- ⚡ Synchronous and asynchronous delivery with BullMQ
- 📊 Complete audit logging of all notifications
- 🔒 Type-safe APIs with request validation
- 🐳 Docker-ready with complete compose setup
- 🧪 Comprehensive test coverage
- 🚀 Production-ready architecture

## Tech Stack

- **Runtime**: Node.js 18+ / TypeScript
- **Framework**: NestJS 10
- **Database**: PostgreSQL 15 (via Prisma ORM)
- **Queue**: BullMQ + Redis
- **Validation**: class-validator / class-transformer
- **Testing**: Jest
- **Containerization**: Docker + Docker Compose

## Domain Model

### Core Entities

**NotificationChannel**
- Represents a configured notification destination
- Stores channel-specific configuration (API keys, webhook URLs, etc.)
- Can be activated/deactivated dynamically
- Supports: `email`, `slack`, `discord`, `line`, `webhook`

**NotificationLog**
- Records every notification attempt
- Tracks status: `pending`, `success`, `failed`
- Stores payload and error details for debugging
- Indexed for fast querying by channel and time

### Relationships

```
NotificationChannel (1) ──── (N) NotificationLog
```

## Getting Started

### Requirements

- Node.js 18+
- PostgreSQL 15+
- Redis 7+
- Docker + Docker Compose (optional, recommended)

### Setup

#### Option 1: Docker Compose (Recommended)

```bash
# Clone and navigate to the project
cd unified-notification-hub

# Copy environment variables
cp .env.example .env

# Start all services (PostgreSQL, Redis, App)
docker compose up -d

# Run migrations
docker compose exec app npx prisma migrate deploy

# Seed demo data
docker compose exec app npm run db:seed

# View logs
docker compose logs -f app
```

The API will be available at `http://localhost:3000`

#### Option 2: Local Development

```bash
# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your PostgreSQL and Redis connection strings

# Generate Prisma client
npm run db:generate

# Run migrations
npm run db:migrate

# Seed demo data
npm run db:seed

# Start development server
npm run dev
```

### Environment Variables

```env
DATABASE_URL="postgresql://user:password@localhost:5432/notification_hub?schema=public"
REDIS_HOST=localhost
REDIS_PORT=6379
PORT=3000
```

## API Reference

### Channel Management

#### Create Channel
```bash
POST /channels
Content-Type: application/json

{
  "type": "slack",
  "name": "Engineering Team Slack",
  "config": {
    "webhookUrl": "https://hooks.slack.com/services/YOUR/WEBHOOK/URL",
    "channel": "#engineering"
  },
  "isActive": true
}
```

#### List Channels
```bash
GET /channels?type=slack&isActive=true
```

#### Get Channel Details
```bash
GET /channels/:id
```

#### Update Channel
```bash
PATCH /channels/:id
Content-Type: application/json

{
  "name": "Updated Channel Name",
  "isActive": false
}
```

#### Delete Channel
```bash
DELETE /channels/:id
```

### Notification Delivery

#### Send Notification (Synchronous)
```bash
POST /notifications/notify
Content-Type: application/json

{
  "channelType": "slack",
  "title": "Deployment Complete",
  "message": "Production deployment finished successfully",
  "metadata": {
    "environment": "production",
    "version": "1.2.3"
  }
}
```

Or using a specific channel ID:
```bash
POST /notifications/notify
Content-Type: application/json

{
  "channelId": "uuid-of-channel",
  "message": "Your notification message"
}
```

#### Send Notification (Asynchronous via Queue)
```bash
POST /notifications/notify/async
Content-Type: application/json

{
  "channelType": "email",
  "title": "Daily Report",
  "message": "Your daily summary is ready"
}
```

Response:
```json
{
  "jobId": "123"
}
```

#### Check Job Status
```bash
GET /notifications/jobs/:jobId
```

#### Get Notification Logs
```bash
GET /notifications/logs?limit=50&offset=0
```

## Example Flow: Complete Vertical Slice

Here's a complete end-to-end example demonstrating the full system:

### 1. Create a Slack Channel
```bash
curl -X POST http://localhost:3000/channels \
  -H "Content-Type: application/json" \
  -d '{
    "type": "slack",
    "name": "Ops Team",
    "config": {
      "webhookUrl": "https://hooks.slack.com/services/YOUR/WEBHOOK",
      "channel": "#ops"
    }
  }'
```

Response:
```json
{
  "id": "a1b2c3d4-...",
  "type": "slack",
  "name": "Ops Team",
  "config": { ... },
  "isActive": true,
  "createdAt": "2025-01-15T10:00:00Z",
  "updatedAt": "2025-01-15T10:00:00Z"
}
```

### 2. Send a Test Notification
```bash
curl -X POST http://localhost:3000/notifications/notify \
  -H "Content-Type: application/json" \
  -d '{
    "channelId": "a1b2c3d4-...",
    "title": "Test Alert",
    "message": "System health check completed"
  }'
```

Response:
```json
{
  "logId": "log-uuid-...",
  "channelId": "a1b2c3d4-...",
  "channelType": "slack",
  "success": true
}
```

### 3. View Notification Logs
```bash
curl http://localhost:3000/notifications/logs?limit=10
```

### 4. Update Channel Configuration
```bash
curl -X PATCH http://localhost:3000/channels/a1b2c3d4-... \
  -H "Content-Type: application/json" \
  -d '{
    "config": {
      "webhookUrl": "https://hooks.slack.com/services/NEW/WEBHOOK",
      "channel": "#alerts"
    }
  }'
```

### 5. Deactivate Channel
```bash
curl -X PATCH http://localhost:3000/channels/a1b2c3d4-... \
  -H "Content-Type: application/json" \
  -d '{ "isActive": false }'
```

## Development Workflow

### Running Tests
```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:cov
```

### Linting & Formatting
```bash
# Lint code
npm run lint

# Auto-fix lint issues
npm run lint:fix

# Format code
npm run format
```

### Database Operations
```bash
# Generate Prisma client
npm run db:generate

# Create migration
npm run db:migrate

# Push schema changes (dev)
npm run db:push

# Seed database
npm run db:seed

# Open Prisma Studio
npm run db:studio
```

### Docker Operations
```bash
# Start services
docker compose up -d

# View logs
docker compose logs -f app

# Rebuild after code changes
docker compose up -d --build

# Stop services
docker compose down

# Reset everything (including volumes)
docker compose down -v
```

## Use Cases

### CI/CD Pipeline Integration
```bash
# Notify on successful deployment
curl -X POST http://localhost:3000/notifications/notify/async \
  -H "Content-Type: application/json" \
  -d '{
    "channelType": "slack",
    "title": "Deployment Success ✅",
    "message": "Version 2.5.0 deployed to production",
    "metadata": {
      "commit": "abc123def",
      "branch": "main",
      "deployer": "github-actions"
    }
  }'
```

### Error Monitoring
```bash
# Alert on critical errors
curl -X POST http://localhost:3000/notifications/notify \
  -H "Content-Type: application/json" \
  -d '{
    "channelType": "discord",
    "title": "🚨 Critical Error Detected",
    "message": "Payment processing failure - immediate attention required",
    "metadata": {
      "severity": "critical",
      "service": "payment-processor",
      "errorCount": 15
    }
  }'
```

### Scheduled Reports
```bash
# Daily summary email
curl -X POST http://localhost:3000/notifications/notify \
  -H "Content-Type: application/json" \
  -d '{
    "channelType": "email",
    "title": "Daily Report - Jan 15, 2025",
    "message": "Active users: 1,234 | Revenue: $12,345 | Orders: 89",
    "metadata": {
      "reportType": "daily",
      "date": "2025-01-15"
    }
  }'
```

### Multi-Channel Broadcasts
```bash
# Send to multiple channels by making parallel requests
# (Future: Could add broadcast endpoint)
```

## Architecture Decisions

### Why NestJS?
- Enterprise-grade TypeScript framework with excellent DI
- Built-in support for modular architecture
- Strong ecosystem for microservices patterns
- Native TypeScript decorators for validation

### Why Prisma?
- Type-safe database access
- Excellent migration workflow
- Built-in connection pooling
- Introspection and seeding support

### Why BullMQ?
- Redis-backed reliable queue
- Built-in retry mechanisms
- Job progress tracking
- Easy integration with NestJS

### Channel Implementation Pattern
All channels implement `INotificationChannel` interface:
```typescript
interface INotificationChannel {
  send(payload: NotificationPayload, config: Record<string, any>): Promise<SendResult>;
}
```

This allows:
- Easy addition of new channels
- Consistent behavior across channels
- Testable in isolation
- Configuration flexibility

## Future Extensions

### Planned Features
- [ ] Channel health monitoring
- [ ] Rate limiting per channel
- [ ] Template system for messages
- [ ] Broadcast to multiple channels in one request
- [ ] Retry policies per channel
- [ ] Notification scheduling
- [ ] WebSocket real-time status updates
- [ ] Admin dashboard UI
- [ ] Metrics and analytics
- [ ] Channel-specific rate limits from config

### Integration Ideas
- [ ] SMS via Twilio
- [ ] Push notifications (Firebase, APNs)
- [ ] Teams/Zoom/other chat platforms
- [ ] SMS via AWS SNS
- [ ] Voice calls via Twilio
- [ ] In-app notifications

### Infrastructure Enhancements
- [ ] Multi-region deployment
- [ ] Circuit breaker pattern
- [ ] Dead letter queue
- [ ] Message deduplication
- [ ] A/B testing for message variants

## Project Structure

```
unified-notification-hub/
├── src/
│   ├── channels/              # Channel implementations
│   │   ├── channel.interface.ts
│   │   ├── channel.factory.ts
│   │   ├── email.channel.ts
│   │   ├── slack.channel.ts
│   │   ├── discord.channel.ts
│   │   ├── line.channel.ts
│   │   └── webhook.channel.ts
│   ├── common/                # Shared utilities
│   │   └── filters/
│   │       └── http-exception.filter.ts
│   ├── config/                # Configuration
│   │   └── config.service.ts
│   ├── database/              # Database services
│   │   └── prisma.service.ts
│   ├── modules/
│   │   ├── channels/          # Channel management module
│   │   │   ├── dto/
│   │   │   ├── channels.controller.ts
│   │   │   ├── channels.service.ts
│   │   │   └── channels.module.ts
│   │   └── notifications/     # Notification delivery module
│   │       ├── dto/
│   │       ├── notifications.controller.ts
│   │       ├── notifications.service.ts
│   │       ├── notification.queue.ts
│   │       └── notifications.module.ts
│   ├── app.module.ts
│   └── main.ts
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.ts                # Seed script
├── test/                      # Test files
│   ├── channels.service.spec.ts
│   └── channel-factory.spec.ts
├── docker-compose.yml
├── Dockerfile
├── .env.example
└── package.json
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Write tests for new features
- Follow existing code style (enforced by ESLint/Prettier)
- Update documentation for API changes
- Keep commits atomic and well-described

## License

MIT

---

**Built with ❤️ for reliable, scalable notification delivery**
