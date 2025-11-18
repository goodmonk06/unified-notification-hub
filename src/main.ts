import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { ConfigService } from './config/config.service';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Global exception filter
  app.useGlobalFilters(new AllExceptionsFilter());

  const configService = app.get(ConfigService);
  const port = configService.port;

  await app.listen(port);
  console.log(`🚀 Notification Hub is running on: http://localhost:${port}`);
  console.log(`📝 API endpoints:`);
  console.log(`   Channel Management:`);
  console.log(`     POST   /channels - Create a notification channel`);
  console.log(`     GET    /channels - List all channels`);
  console.log(`     GET    /channels/:id - Get channel details`);
  console.log(`     PATCH  /channels/:id - Update a channel`);
  console.log(`     DELETE /channels/:id - Delete a channel`);
  console.log(`   Notifications:`);
  console.log(`     POST   /notifications/notify - Send notification synchronously`);
  console.log(`     POST   /notifications/notify/async - Send notification asynchronously (via queue)`);
  console.log(`     GET    /notifications/logs - Get notification logs`);
  console.log(`     GET    /notifications/jobs/:jobId - Get job status`);
}

bootstrap();
