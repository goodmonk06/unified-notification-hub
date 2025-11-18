import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Clean existing data (optional - comment out if you want to keep existing data)
  await prisma.notificationLog.deleteMany();
  await prisma.notificationChannel.deleteMany();

  // Seed notification channels
  console.log('Creating notification channels...');

  const slackChannel = await prisma.notificationChannel.create({
    data: {
      type: 'slack',
      name: 'Engineering Team Slack',
      config: {
        webhookUrl: 'https://hooks.slack.com/services/YOUR/WEBHOOK/URL',
        channel: '#engineering',
        username: 'Notification Bot',
      },
      isActive: true,
    },
  });

  const emailChannel = await prisma.notificationChannel.create({
    data: {
      type: 'email',
      name: 'Alert Email',
      config: {
        to: 'alerts@example.com',
        from: 'noreply@notificationhub.com',
        cc: 'team@example.com',
      },
      isActive: true,
    },
  });

  const discordChannel = await prisma.notificationChannel.create({
    data: {
      type: 'discord',
      name: 'Operations Discord',
      config: {
        webhookUrl: 'https://discord.com/api/webhooks/YOUR/WEBHOOK',
        username: 'Notification Bot',
      },
      isActive: true,
    },
  });

  const lineChannel = await prisma.notificationChannel.create({
    data: {
      type: 'line',
      name: 'LINE Notify - Critical Alerts',
      config: {
        token: 'YOUR_LINE_NOTIFY_TOKEN',
      },
      isActive: true,
    },
  });

  const webhookChannel = await prisma.notificationChannel.create({
    data: {
      type: 'webhook',
      name: 'Custom Webhook Integration',
      config: {
        url: 'https://example.com/api/webhooks/notifications',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Api-Key': 'your-api-key',
        },
      },
      isActive: true,
    },
  });

  const inactiveChannel = await prisma.notificationChannel.create({
    data: {
      type: 'email',
      name: 'Deprecated Email Channel',
      config: {
        to: 'deprecated@example.com',
        from: 'noreply@notificationhub.com',
      },
      isActive: false,
    },
  });

  console.log('✅ Created channels:', {
    slack: slackChannel.id,
    email: emailChannel.id,
    discord: discordChannel.id,
    line: lineChannel.id,
    webhook: webhookChannel.id,
    inactive: inactiveChannel.id,
  });

  // Seed some sample notification logs
  console.log('Creating sample notification logs...');

  await prisma.notificationLog.create({
    data: {
      channelId: slackChannel.id,
      status: 'success',
      payload: {
        title: 'Deployment Successful',
        message: 'Production deployment completed successfully',
        metadata: {
          environment: 'production',
          version: '1.2.3',
        },
      },
    },
  });

  await prisma.notificationLog.create({
    data: {
      channelId: emailChannel.id,
      status: 'success',
      payload: {
        title: 'Daily Report',
        message: 'Daily system health report',
        metadata: {
          date: new Date().toISOString().split('T')[0],
          status: 'healthy',
        },
      },
    },
  });

  await prisma.notificationLog.create({
    data: {
      channelId: slackChannel.id,
      status: 'failed',
      payload: {
        title: 'API Error',
        message: 'High error rate detected',
        metadata: {
          errorRate: '25%',
        },
      },
      error: {
        message: 'Failed to send webhook request',
        code: 'NETWORK_ERROR',
      },
    },
  });

  console.log('✅ Created sample notification logs');

  console.log('🎉 Seed completed successfully!');
  console.log('\nYou can now test the API with these channel IDs:');
  console.log(`  Slack:   ${slackChannel.id}`);
  console.log(`  Email:   ${emailChannel.id}`);
  console.log(`  Discord: ${discordChannel.id}`);
  console.log(`  LINE:    ${lineChannel.id}`);
  console.log(`  Webhook: ${webhookChannel.id}`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
