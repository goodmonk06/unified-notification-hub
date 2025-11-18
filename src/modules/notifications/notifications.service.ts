import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ChannelFactory } from '../../channels/channel.factory';
import { SendNotificationDto } from './dto/send-notification.dto';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly channelFactory: ChannelFactory,
  ) {}

  async sendNotification(dto: SendNotificationDto) {
    let channel;
    let channelConfig;

    // channelIdが指定されている場合はDBから取得
    if (dto.channelId) {
      channel = await this.prisma.notificationChannel.findUnique({
        where: { id: dto.channelId },
      });

      if (!channel) {
        throw new NotFoundException(`Channel with ID ${dto.channelId} not found`);
      }

      if (!channel.isActive) {
        throw new Error(`Channel ${dto.channelId} is inactive`);
      }

      channelConfig = channel.config as Record<string, any>;
    } else if (dto.channelType) {
      // channelTypeが指定されている場合は最初の有効なチャネルを取得
      channel = await this.prisma.notificationChannel.findFirst({
        where: {
          type: dto.channelType,
          isActive: true,
        },
      });

      if (!channel) {
        throw new NotFoundException(
          `No active channel found for type ${dto.channelType}`
        );
      }

      channelConfig = channel.config as Record<string, any>;
    } else {
      throw new Error('Either channelId or channelType must be specified');
    }

    // ログ作成（pending状態）
    const log = await this.prisma.notificationLog.create({
      data: {
        channelId: channel.id,
        status: 'pending',
        payload: {
          title: dto.title,
          message: dto.message,
          metadata: dto.metadata,
        },
      },
    });

    try {
      // チャネル実装を取得して送信
      const channelImpl = this.channelFactory.getChannel(channel.type);
      const result = await channelImpl.send(
        {
          title: dto.title,
          message: dto.message,
          metadata: dto.metadata,
        },
        channelConfig
      );

      // ログ更新（success/failed）
      await this.prisma.notificationLog.update({
        where: { id: log.id },
        data: {
          status: result.success ? 'success' : 'failed',
          error: result.success ? null : { message: result.error },
        },
      });

      return {
        logId: log.id,
        channelId: channel.id,
        channelType: channel.type,
        success: result.success,
      };
    } catch (error) {
      // エラー時のログ更新
      await this.prisma.notificationLog.update({
        where: { id: log.id },
        data: {
          status: 'failed',
          error: {
            message: error.message,
            stack: error.stack,
          },
        },
      });

      throw error;
    }
  }

  async getLogs(limit: number = 50, offset: number = 0) {
    const logs = await this.prisma.notificationLog.findMany({
      take: limit,
      skip: offset,
      orderBy: { createdAt: 'desc' },
      include: {
        channel: {
          select: {
            id: true,
            type: true,
            name: true,
          },
        },
      },
    });

    return logs;
  }
}
