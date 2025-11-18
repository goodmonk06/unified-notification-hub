import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateChannelDto } from './dto/create-channel.dto';
import { UpdateChannelDto } from './dto/update-channel.dto';

@Injectable()
export class ChannelsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateChannelDto) {
    return this.prisma.notificationChannel.create({
      data: {
        type: dto.type,
        name: dto.name,
        config: dto.config,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async findAll(type?: string, isActive?: boolean) {
    const where: any = {};

    if (type) {
      where.type = type;
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    return this.prisma.notificationChannel.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const channel = await this.prisma.notificationChannel.findUnique({
      where: { id },
      include: {
        logs: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!channel) {
      throw new NotFoundException(`Channel with ID ${id} not found`);
    }

    return channel;
  }

  async update(id: string, dto: UpdateChannelDto) {
    const channel = await this.prisma.notificationChannel.findUnique({
      where: { id },
    });

    if (!channel) {
      throw new NotFoundException(`Channel with ID ${id} not found`);
    }

    return this.prisma.notificationChannel.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    const channel = await this.prisma.notificationChannel.findUnique({
      where: { id },
    });

    if (!channel) {
      throw new NotFoundException(`Channel with ID ${id} not found`);
    }

    return this.prisma.notificationChannel.delete({
      where: { id },
    });
  }
}
