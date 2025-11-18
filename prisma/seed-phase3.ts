/**
 * Phase 3 Comprehensive Seed Script
 * Creates rich demo data for all entities
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting Phase 3 seed...');

  // Clean existing data
  console.log('Cleaning existing data...');
  await prisma.deliveryAttempt.deleteMany();
  await prisma.notificationBatchItem.deleteMany();
  await prisma.notificationBatch.deleteMany();
  await prisma.scheduleExecution.deleteMany();
  await prisma.notificationSchedule.deleteMany();
  await prisma.notificationLog.deleteMany();
  await prisma.channelGroupMembership.deleteMany();
  await prisma.channelGroup.deleteMany();
  await prisma.notificationTemplate.deleteMany();
  await prisma.notificationChannel.deleteMany();

  // 1. Create Notification Channels
  console.log('Creating notification channels...');

  const slackOps = await prisma.notificationChannel.create({
    data: {
      type: 'slack',
      name: 'Operations Team',
      description: 'Main operations Slack channel',
      config: { webhookUrl: 'https://hooks.slack.com/services/ops', channel: '#ops' },
      tags: ['operations', 'critical'],
      isActive: true,
    },
  });

  const slackEng = await prisma.notificationChannel.create({
    data: {
      type: 'slack',
      name: 'Engineering Team',
      description: 'Engineering team Slack channel',
      config: { webhookUrl: 'https://hooks.slack.com/services/eng', channel: '#engineering' },
      tags: ['engineering', 'development'],
      isActive: true,
    },
  });

  const emailAlerts = await prisma.notificationChannel.create({
    data: {
      type: 'email',
      name: 'Critical Alerts Email',
      description: 'Email for critical system alerts',
      config: { to: 'alerts@example.com', from: 'noreply@notificationhub.com' },
      tags: ['critical', 'alerts'],
      isActive: true,
    },
  });

  const discordGeneral = await prisma.notificationChannel.create({
    data: {
      type: 'discord',
      name: 'General Discord',
      config: { webhookUrl: 'https://discord.com/api/webhooks/general' },
      tags: ['general', 'community'],
      isActive: true,
    },
  });

  const lineNotify = await prisma.notificationChannel.create({
    data: {
      type: 'line',
      name: 'LINE Notify - Japan Team',
      config: { token: 'LINE_NOTIFY_TOKEN_HERE' },
      tags: ['japan', 'mobile'],
      isActive: true,
    },
  });

  // 2. Create Channel Groups
  console.log('Creating channel groups...');

  const criticalGroup = await prisma.channelGroup.create({
    data: {
      name: 'Critical Alerts',
      description: 'All critical notification channels',
      isActive: true,
    },
  });

  await prisma.channelGroupMembership.createMany({
    data: [
      { groupId: criticalGroup.id, channelId: slackOps.id, priority: 10 },
      { groupId: criticalGroup.id, channelId: emailAlerts.id, priority: 9 },
      { groupId: criticalGroup.id, channelId: discordGeneral.id, priority: 5 },
    ],
  });

  const teamGroup = await prisma.channelGroup.create({
    data: {
      name: 'All Teams',
      description: 'Broadcast to all team channels',
      isActive: true,
    },
  });

  await prisma.channelGroupMembership.createMany({
    data: [
      { groupId: teamGroup.id, channelId: slackOps.id, priority: 5 },
      { groupId: teamGroup.id, channelId: slackEng.id, priority: 5 },
      { groupId: teamGroup.id, channelId: lineNotify.id, priority: 3 },
    ],
  });

  // 3. Create Notification Templates
  console.log('Creating notification templates...');

  const deploymentTemplate = await prisma.notificationTemplate.create({
    data: {
      name: 'deployment-success',
      description: 'Template for successful deployment notifications',
      subject: 'Deployment Complete: {{environment}}',
      body: '✅ Deployment to {{environment}} completed successfully!\n\nVersion: {{version}}\nCommit: {{commit}}\nDeployer: {{deployer}}\nDuration: {{duration}}',
      variables: ['environment', 'version', 'commit', 'deployer', 'duration'],
      channelType: null,
      tags: ['deployment', 'success'],
      isActive: true,
    },
  });

  const errorTemplate = await prisma.notificationTemplate.create({
    data: {
      name: 'error-alert',
      description: 'Template for error alerts',
      subject: '🚨 Error Alert: {{service}}',
      body: '🚨 **Error Detected**\n\nService: {{service}}\nError: {{error}}\nSeverity: {{severity}}\nTime: {{timestamp}}\n\n{{details}}',
      variables: ['service', 'error', 'severity', 'timestamp', 'details'],
      tags: ['error', 'alert'],
      isActive: true,
    },
  });

  const dailyReportTemplate = await prisma.notificationTemplate.create({
    data: {
      name: 'daily-report',
      description: 'Daily system report template',
      subject: 'Daily Report - {{date}}',
      body: '📊 Daily System Report - {{date}}\n\nActive Users: {{activeUsers}}\nRequests: {{requests}}\nErrors: {{errors}}\nUptime: {{uptime}}%\n\nStatus: {{status}}',
      variables: ['date', 'activeUsers', 'requests', 'errors', 'uptime', 'status'],
      tags: ['report', 'daily'],
      isActive: true,
    },
  });

  // 4. Create Sample Notification Logs
  console.log('Creating sample notification logs...');

  await prisma.notificationLog.create({
    data: {
      channelId: slackOps.id,
      templateId: deploymentTemplate.id,
      status: 'success',
      priority: 'high',
      payload: {
        environment: 'production',
        version: '2.1.0',
        commit: 'abc123',
        deployer: 'CI/CD',
        duration: '5m 32s',
      },
      deliveredAt: new Date(),
      tags: ['deployment'],
    },
  });

  await prisma.notificationLog.create({
    data: {
      channelId: emailAlerts.id,
      templateId: errorTemplate.id,
      status: 'success',
      priority: 'urgent',
      payload: {
        service: 'API Gateway',
        error: '500 Internal Server Error',
        severity: 'critical',
        timestamp: new Date().toISOString(),
        details: 'Database connection pool exhausted',
      },
      deliveredAt: new Date(),
      tags: ['error', 'critical'],
    },
  });

  console.log('✅ Phase 3 seed completed!');
  console.log('\nCreated:');
  console.log(`  - 5 Notification Channels`);
  console.log(`  - 2 Channel Groups`);
  console.log(`  - 3 Notification Templates`);
  console.log(`  - Sample notification logs`);
  console.log('\nChannel IDs:');
  console.log(`  Slack Ops:   ${slackOps.id}`);
  console.log(`  Slack Eng:   ${slackEng.id}`);
  console.log(`  Email:       ${emailAlerts.id}`);
  console.log('\nTemplate Names:');
  console.log(`  - deployment-success`);
  console.log(`  - error-alert`);
  console.log(`  - daily-report`);
  console.log('\nGroup IDs:');
  console.log(`  Critical:    ${criticalGroup.id}`);
  console.log(`  All Teams:   ${teamGroup.id}`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
