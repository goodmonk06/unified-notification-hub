import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateTemplateDto } from './dto/create-template.dto';
import { UpdateTemplateDto } from './dto/update-template.dto';
import { RenderTemplateDto } from './dto/render-template.dto';
import { SimpleTemplateRenderer, ITemplateRenderer } from '../../lib/adapters/template-renderer.interface';
import { Logger } from '../../lib/logger';
import { MetricsService } from '../../lib/metrics';
import { EventBus } from '../../lib/events/event-bus';
import { TemplateRenderedEvent } from '../../lib/events/notification.events';

@Injectable()
export class TemplatesService {
  private renderer: ITemplateRenderer;
  private logger = Logger.create('TemplatesService');

  constructor(
    private readonly prisma: PrismaService,
    private readonly metrics: MetricsService,
    private readonly eventBus: EventBus,
  ) {
    this.renderer = new SimpleTemplateRenderer();
  }

  async create(dto: CreateTemplateDto) {
    this.logger.info('Creating template', { name: dto.name });

    // Validate template syntax
    const validation = await this.renderer.validateTemplate(dto.body);
    if (!validation.valid) {
      throw new BadRequestException({
        message: 'Invalid template syntax',
        errors: validation.errors,
      });
    }

    // Extract variables if not provided
    const variables = dto.variables || this.renderer.extractVariables(dto.body);

    const template = await this.prisma.notificationTemplate.create({
      data: {
        name: dto.name,
        description: dto.description,
        subject: dto.subject,
        body: dto.body,
        variables,
        channelType: dto.channelType,
        isActive: dto.isActive ?? true,
        tags: dto.tags || [],
        metadata: dto.metadata,
      },
    });

    this.metrics.incrementCounter('template_created', { channelType: dto.channelType || 'any' });
    this.logger.info('Template created', { templateId: template.id, name: template.name });

    return template;
  }

  async findAll(channelType?: string, tags?: string[], isActive?: boolean) {
    const where: any = {};

    if (channelType) {
      where.OR = [{ channelType }, { channelType: null }];
    }

    if (tags && tags.length > 0) {
      where.tags = { hasSome: tags };
    }

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    return this.prisma.notificationTemplate.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const template = await this.prisma.notificationTemplate.findUnique({
      where: { id },
      include: {
        logs: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            status: true,
            createdAt: true,
            channel: {
              select: {
                id: true,
                name: true,
                type: true,
              },
            },
          },
        },
        _count: {
          select: {
            logs: true,
            schedules: true,
          },
        },
      },
    });

    if (!template) {
      throw new NotFoundException(`Template with ID ${id} not found`);
    }

    return template;
  }

  async findByName(name: string) {
    const template = await this.prisma.notificationTemplate.findUnique({
      where: { name },
    });

    if (!template) {
      throw new NotFoundException(`Template with name "${name}" not found`);
    }

    return template;
  }

  async update(id: string, dto: UpdateTemplateDto) {
    const existing = await this.prisma.notificationTemplate.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Template with ID ${id} not found`);
    }

    // If body is being updated, validate and extract variables
    let variables = dto.variables;
    if (dto.body) {
      const validation = await this.renderer.validateTemplate(dto.body);
      if (!validation.valid) {
        throw new BadRequestException({
          message: 'Invalid template syntax',
          errors: validation.errors,
        });
      }

      if (!variables) {
        variables = this.renderer.extractVariables(dto.body);
      }
    }

    const template = await this.prisma.notificationTemplate.update({
      where: { id },
      data: {
        ...dto,
        variables,
      },
    });

    this.logger.info('Template updated', { templateId: id });
    return template;
  }

  async remove(id: string) {
    const existing = await this.prisma.notificationTemplate.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            schedules: true,
          },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException(`Template with ID ${id} not found`);
    }

    if (existing._count.schedules > 0) {
      throw new BadRequestException(
        `Cannot delete template: ${existing._count.schedules} active schedules are using it`,
      );
    }

    await this.prisma.notificationTemplate.delete({
      where: { id },
    });

    this.logger.info('Template deleted', { templateId: id });
    return { deleted: true, id };
  }

  async render(dto: RenderTemplateDto) {
    const startTime = Date.now();
    let template: any;
    let templateBody: string;

    // Get template by ID, name, or use provided body
    if (dto.templateId) {
      template = await this.findOne(dto.templateId);
      templateBody = template.body;
    } else if (dto.templateName) {
      template = await this.findByName(dto.templateName);
      templateBody = template.body;
    } else if (dto.templateBody) {
      templateBody = dto.templateBody;
    } else {
      throw new BadRequestException(
        'Either templateId, templateName, or templateBody must be provided',
      );
    }

    // Render the template
    const result = await this.renderer.render(templateBody, dto.variables);

    const duration = Date.now() - startTime;
    this.metrics.recordHistogram('template_render_duration_ms', duration);

    // Emit event
    if (template) {
      const event: TemplateRenderedEvent = {
        eventType: 'template.rendered',
        timestamp: new Date(),
        aggregateId: template.id,
        data: {
          templateName: template.name,
          variables: dto.variables,
          outputLength: result.output.length,
        },
      };
      this.eventBus.emitSync(event);
    }

    this.logger.info('Template rendered', {
      templateId: template?.id,
      durationMs: duration,
      missingVars: result.missingVariables?.length || 0,
    });

    return {
      ...result,
      templateId: template?.id,
      templateName: template?.name,
      subject: template?.subject,
    };
  }

  async preview(id: string, variables: Record<string, any>) {
    const template = await this.findOne(id);

    const result = await this.renderer.render(template.body, variables);

    return {
      ...result,
      template: {
        id: template.id,
        name: template.name,
        subject: template.subject,
        variables: template.variables,
      },
    };
  }
}
