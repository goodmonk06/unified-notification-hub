import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ChannelsService } from '../src/modules/channels/channels.service';
import { PrismaService } from '../src/database/prisma.service';
import { ChannelType } from '../src/channels/channel.interface';

describe('ChannelsService', () => {
  let service: ChannelsService;
  let prisma: PrismaService;

  const mockPrismaService = {
    notificationChannel: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChannelsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<ChannelsService>(ChannelsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new channel', async () => {
      const dto = {
        type: ChannelType.SLACK,
        name: 'Test Slack Channel',
        config: { webhookUrl: 'https://hooks.slack.com/test' },
        isActive: true,
      };

      const expectedResult = {
        id: '123',
        ...dto,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.notificationChannel.create.mockResolvedValue(expectedResult);

      const result = await service.create(dto);

      expect(result).toEqual(expectedResult);
      expect(mockPrismaService.notificationChannel.create).toHaveBeenCalledWith({
        data: dto,
      });
    });

    it('should default isActive to true if not provided', async () => {
      const dto = {
        type: ChannelType.EMAIL,
        name: 'Test Email Channel',
        config: { to: 'test@example.com' },
      };

      const expectedResult = {
        id: '456',
        ...dto,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.notificationChannel.create.mockResolvedValue(expectedResult);

      await service.create(dto);

      expect(mockPrismaService.notificationChannel.create).toHaveBeenCalledWith({
        data: {
          ...dto,
          isActive: true,
        },
      });
    });
  });

  describe('findAll', () => {
    it('should return all channels', async () => {
      const channels = [
        {
          id: '1',
          type: ChannelType.SLACK,
          name: 'Slack Channel',
          config: {},
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: '2',
          type: ChannelType.EMAIL,
          name: 'Email Channel',
          config: {},
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockPrismaService.notificationChannel.findMany.mockResolvedValue(channels);

      const result = await service.findAll();

      expect(result).toEqual(channels);
      expect(mockPrismaService.notificationChannel.findMany).toHaveBeenCalledWith({
        where: {},
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should filter by type', async () => {
      const channels = [
        {
          id: '1',
          type: ChannelType.SLACK,
          name: 'Slack Channel',
          config: {},
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockPrismaService.notificationChannel.findMany.mockResolvedValue(channels);

      await service.findAll('slack');

      expect(mockPrismaService.notificationChannel.findMany).toHaveBeenCalledWith({
        where: { type: 'slack' },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should filter by isActive', async () => {
      await service.findAll(undefined, true);

      expect(mockPrismaService.notificationChannel.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('findOne', () => {
    it('should return a channel by id', async () => {
      const channel = {
        id: '123',
        type: ChannelType.SLACK,
        name: 'Test Channel',
        config: {},
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        logs: [],
      };

      mockPrismaService.notificationChannel.findUnique.mockResolvedValue(channel);

      const result = await service.findOne('123');

      expect(result).toEqual(channel);
      expect(mockPrismaService.notificationChannel.findUnique).toHaveBeenCalledWith({
        where: { id: '123' },
        include: {
          logs: {
            take: 10,
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    });

    it('should throw NotFoundException if channel not found', async () => {
      mockPrismaService.notificationChannel.findUnique.mockResolvedValue(null);

      await expect(service.findOne('999')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a channel', async () => {
      const existingChannel = {
        id: '123',
        type: ChannelType.SLACK,
        name: 'Old Name',
        config: {},
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updateDto = {
        name: 'New Name',
        isActive: false,
      };

      const updatedChannel = {
        ...existingChannel,
        ...updateDto,
      };

      mockPrismaService.notificationChannel.findUnique.mockResolvedValue(existingChannel);
      mockPrismaService.notificationChannel.update.mockResolvedValue(updatedChannel);

      const result = await service.update('123', updateDto);

      expect(result).toEqual(updatedChannel);
      expect(mockPrismaService.notificationChannel.update).toHaveBeenCalledWith({
        where: { id: '123' },
        data: updateDto,
      });
    });

    it('should throw NotFoundException if channel not found', async () => {
      mockPrismaService.notificationChannel.findUnique.mockResolvedValue(null);

      await expect(service.update('999', { name: 'New Name' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should delete a channel', async () => {
      const channel = {
        id: '123',
        type: ChannelType.SLACK,
        name: 'Test Channel',
        config: {},
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.notificationChannel.findUnique.mockResolvedValue(channel);
      mockPrismaService.notificationChannel.delete.mockResolvedValue(channel);

      const result = await service.remove('123');

      expect(result).toEqual(channel);
      expect(mockPrismaService.notificationChannel.delete).toHaveBeenCalledWith({
        where: { id: '123' },
      });
    });

    it('should throw NotFoundException if channel not found', async () => {
      mockPrismaService.notificationChannel.findUnique.mockResolvedValue(null);

      await expect(service.remove('999')).rejects.toThrow(NotFoundException);
    });
  });
});
