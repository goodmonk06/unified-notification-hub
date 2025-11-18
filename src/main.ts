import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from './config/config.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const port = configService.port;

  await app.listen(port);
  console.log(`🚀 Notification Hub is running on: http://localhost:${port}`);
  console.log(`📝 API endpoints:`);
  console.log(`   POST /notifications/notify - Send notification synchronously`);
  console.log(`   POST /notifications/notify/async - Send notification asynchronously (via queue)`);
  console.log(`   GET  /notifications/logs - Get notification logs`);
  console.log(`   GET  /notifications/jobs/:jobId - Get job status`);
}

bootstrap();
