import { Test, TestingModule } from '@nestjs/testing';
import { TemplatesService } from '../src/modules/templates/templates.service';
import { PrismaService } from '../src/database/prisma.service';
import { MetricsService } from '../src/lib/metrics';
import { EventBus } from '../src/lib/events/event-bus';

describe('TemplatesService (Integration)', () => {
  let service: TemplatesService;
  let prisma: PrismaService;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TemplatesService, PrismaService, MetricsService, EventBus],
    }).compile();

    service = module.get<TemplatesService>(TemplatesService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('Template Rendering Flow', () => {
    it('should create a template and render it with variables', async () => {
      const templateDto = {
        name: `test-template-${Date.now()}`,
        body: 'Hello {{name}}, your order {{orderId}} is {{status}}!',
        variables: ['name', 'orderId', 'status'],
        tags: ['test', 'order'],
      };

      const template = await service.create(templateDto);

      expect(template).toBeDefined();
      expect(template.name).toBe(templateDto.name);
      expect(template.variables).toEqual(templateDto.variables);

      const renderResult = await service.render({
        templateId: template.id,
        variables: {
          name: 'Alice',
          orderId: 'ORD-123',
          status: 'shipped',
        },
      });

      expect(renderResult.output).toBe('Hello Alice, your order ORD-123 is shipped!');
      expect(renderResult.missingVariables).toBeUndefined();

      // Cleanup
      await prisma.notificationTemplate.delete({ where: { id: template.id } });
    });

    it('should detect missing variables when rendering', async () => {
      const renderResult = await service.render({
        templateBody: 'Order {{orderId}} status: {{status}}',
        variables: {
          orderId: '123',
          // status is missing
        },
      });

      expect(renderResult.output).toContain('{{status}}');
      expect(renderResult.missingVariables).toContain('status');
    });

    it('should validate template syntax', async () => {
      const invalidTemplate = {
        name: `invalid-template-${Date.now()}`,
        body: 'Hello {{name}}, your order {{orderId is missing closing brace',
      };

      await expect(service.create(invalidTemplate)).rejects.toThrow('Invalid template syntax');
    });
  });
});
