#!/usr/bin/env ts-node

/**
 * Notification Hub CLI
 * Useful commands for managing the notification system
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const commands = {
  async stats() {
    console.log('📊 Notification Hub Statistics\n');

    const channels = await prisma.notificationChannel.count();
    const activeChannels = await prisma.notificationChannel.count({
      where: { isActive: true },
    });

    const templates = await prisma.notificationTemplate.count();
    const logs = await prisma.notificationLog.count();

    const statusCounts = await prisma.notificationLog.groupBy({
      by: ['status'],
      _count: true,
    });

    const batches = await prisma.notificationBatch.count();

    console.log(`Channels: ${channels} (${activeChannels} active)`);
    console.log(`Templates: ${templates}`);
    console.log(`Total Notifications: ${logs}`);
    console.log('\nNotification Status:');
    statusCounts.forEach((s) => {
      console.log(`  ${s.status}: ${s._count}`);
    });
    console.log(`\nBatches: ${batches}`);
  },

  async listChannels() {
    console.log('📡 Notification Channels\n');

    const channels = await prisma.notificationChannel.findMany({
      orderBy: { createdAt: 'desc' },
    });

    if (channels.length === 0) {
      console.log('No channels found. Run seed script first!');
      return;
    }

    channels.forEach((ch) => {
      const status = ch.isActive ? '✓' : '✗';
      console.log(`[${status}] ${ch.name}`);
      console.log(`    ID: ${ch.id}`);
      console.log(`    Type: ${ch.type}`);
      console.log(`    Tags: ${ch.tags.join(', ') || 'none'}`);
      console.log('');
    });
  },

  async listTemplates() {
    console.log('📝 Notification Templates\n');

    const templates = await prisma.notificationTemplate.findMany({
      orderBy: { createdAt: 'desc' },
    });

    if (templates.length === 0) {
      console.log('No templates found. Run seed script first!');
      return;
    }

    templates.forEach((t) => {
      const status = t.isActive ? '✓' : '✗';
      console.log(`[${status}] ${t.name}`);
      console.log(`    ID: ${t.id}`);
      console.log(`    Variables: ${t.variables.join(', ')}`);
      console.log(`    Tags: ${t.tags.join(', ') || 'none'}`);
      console.log('');
    });
  },

  async recentLogs(limit: number = 10) {
    console.log(`📜 Recent Notifications (last ${limit})\n`);

    const logs = await prisma.notificationLog.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        channel: {
          select: { name: true, type: true },
        },
        template: {
          select: { name: true },
        },
      },
    });

    if (logs.length === 0) {
      console.log('No notifications yet.');
      return;
    }

    logs.forEach((log) => {
      const statusIcon =
        log.status === 'success' ? '✓' : log.status === 'failed' ? '✗' : '⋯';
      console.log(`[${statusIcon}] ${log.channel.name} (${log.channel.type})`);
      console.log(`    Status: ${log.status}`);
      console.log(`    Template: ${log.template?.name || 'none'}`);
      console.log(`    Created: ${log.createdAt.toISOString()}`);
      console.log('');
    });
  },

  help() {
    console.log(`
Notification Hub CLI

Usage: npm run cli <command> [args]

Commands:
  stats          Show system statistics
  listChannels   List all notification channels
  listTemplates  List all notification templates
  recentLogs     Show recent notification logs

Examples:
  npm run cli stats
  npm run cli listChannels
  npm run cli recentLogs
`);
  },
};

async function main() {
  const [, , command, ...args] = process.argv;

  if (!command || command === 'help' || command === '--help') {
    commands.help();
    process.exit(0);
  }

  const cmd = commands[command as keyof typeof commands];

  if (!cmd) {
    console.error(`Unknown command: ${command}`);
    commands.help();
    process.exit(1);
  }

  await cmd(...args);
}

main()
  .catch((e) => {
    console.error('Error:', e.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
