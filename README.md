# unified-notification-hub

メール・LINE・Discord・Slack・SMSなどをまとめて扱う通知ハブ。どのサービスからも同じAPIで通知を投げられるバックエンド。

## Tech Stack

- Node.js + TypeScript
- NestJS (フレームワーク)
- PostgreSQL (データベース)
- Prisma (ORM)
- BullMQ + Redis (キュー処理)
- 外部通知API各種 (Email, Slack, Discord, LINE Notify, Webhook)

## Features

- 複数チャネル対応 (Email, Slack, Discord, LINE Notify, Webhook)
- チャネル設定はDBで管理
- 同期/非同期送信をサポート (BullMQ)
- 送信履歴のログ記録
- 拡張可能なチャネルアーキテクチャ

## Getting Started

### 前提条件

- Node.js 18+
- PostgreSQL
- Redis

### セットアップ

```bash
# 依存関係のインストール
npm install

# 環境変数設定
cp .env.example .env
# .envを編集してDATABASE_URL, REDIS_HOST等を設定

# Prismaセットアップ
npx prisma generate
npx prisma migrate dev --name init

# 開発サーバー起動
npm run dev
```

### ディレクトリ構成

```
src/
├── config/              # 設定管理
├── database/            # Prismaサービス
├── channels/            # チャネル実装
│   ├── channel.interface.ts
│   ├── channel.factory.ts
│   ├── email.channel.ts
│   ├── slack.channel.ts
│   ├── discord.channel.ts
│   ├── line.channel.ts
│   └── webhook.channel.ts
├── modules/
│   └── notifications/   # 通知モジュール
│       ├── dto/
│       ├── notifications.controller.ts
│       ├── notifications.service.ts
│       ├── notifications.module.ts
│       └── notification.queue.ts
├── app.module.ts
└── main.ts
```

## API エンドポイント

### POST /notifications/notify (同期送信)

通知を同期的に送信します。

```bash
curl -X POST http://localhost:3000/notifications/notify \
  -H "Content-Type: application/json" \
  -d '{
    "channelType": "slack",
    "message": "デプロイが完了しました",
    "title": "デプロイ通知",
    "metadata": {
      "environment": "production"
    }
  }'
```

### POST /notifications/notify/async (非同期送信)

通知をキュー経由で非同期に送信します。

```bash
curl -X POST http://localhost:3000/notifications/notify/async \
  -H "Content-Type: application/json" \
  -d '{
    "channelId": "uuid-of-channel",
    "message": "バッチ処理が完了しました"
  }'
```

### GET /notifications/logs

通知ログを取得します。

```bash
# 最新50件取得
curl http://localhost:3000/notifications/logs

# ページネーション
curl "http://localhost:3000/notifications/logs?limit=20&offset=0"
```

### GET /notifications/jobs/:jobId

非同期ジョブのステータスを確認します。

```bash
curl http://localhost:3000/notifications/jobs/{jobId}
```

## データベーススキーマ

### NotificationChannel

チャネル設定を保存するテーブル。

```typescript
{
  id: string (uuid)
  type: string (email, slack, discord, line, webhook)
  name: string
  config: JSON (APIキー、Webhook URL等)
  isActive: boolean
  createdAt: DateTime
  updatedAt: DateTime
}
```

### NotificationLog

送信履歴を保存するテーブル。

```typescript
{
  id: string (uuid)
  channelId: string
  status: string (pending, success, failed)
  payload: JSON (送信内容)
  error: JSON (エラー情報)
  createdAt: DateTime
}
```

## ユースケース

### 1. CI/CDパイプラインからの通知

```bash
# デプロイ完了をSlackに通知
curl -X POST http://localhost:3000/notifications/notify \
  -H "Content-Type: application/json" \
  -d '{
    "channelType": "slack",
    "title": "デプロイ完了",
    "message": "Production環境へのデプロイが正常に完了しました",
    "metadata": {
      "commit": "abc123",
      "branch": "main"
    }
  }'
```

### 2. エラー監視からの緊急通知

```bash
# 複数チャネルへ送信（事前にチャネル登録が必要）
curl -X POST http://localhost:3000/notifications/notify/async \
  -H "Content-Type: application/json" \
  -d '{
    "channelId": "slack-ops-channel-id",
    "title": "🚨 エラー検知",
    "message": "API応答時間が5秒を超えています"
  }'
```

### 3. 定期レポート配信

```bash
# メールで日次レポート送信
curl -X POST http://localhost:3000/notifications/notify \
  -H "Content-Type: application/json" \
  -d '{
    "channelType": "email",
    "title": "日次レポート",
    "message": "本日のアクティブユーザー数: 1,234",
    "metadata": {
      "date": "2025-01-15"
    }
  }'
```

### 4. Webhookによるカスタム連携

```bash
# 外部システムへWebhook送信
curl -X POST http://localhost:3000/notifications/notify \
  -H "Content-Type: application/json" \
  -d '{
    "channelType": "webhook",
    "message": "新規ユーザー登録がありました",
    "metadata": {
      "userId": "user-123",
      "email": "user@example.com"
    }
  }'
```

## チャネル設定例

チャネルは事前にDBへ登録が必要です。Prisma Studioまたは直接SQLで登録してください。

```sql
-- Slackチャネル例
INSERT INTO notification_channels (id, type, name, config, "isActive")
VALUES (
  gen_random_uuid(),
  'slack',
  'ops-channel',
  '{"webhookUrl": "https://hooks.slack.com/services/YOUR/WEBHOOK/URL", "channel": "#ops"}',
  true
);

-- Emailチャネル例
INSERT INTO notification_channels (id, type, name, config, "isActive")
VALUES (
  gen_random_uuid(),
  'email',
  'alert-email',
  '{"to": "alerts@example.com", "from": "noreply@example.com"}',
  true
);
```

## 拡張方法

新しいチャネルを追加する場合:

1. `src/channels/` に新しいチャネルクラスを作成
2. `INotificationChannel` インターフェースを実装
3. `ChannelFactory` に登録
4. `NotificationsModule` のprovidersに追加

## License

MIT
