import { Injectable } from '@nestjs/common';
import * as dotenv from 'dotenv';

dotenv.config();

@Injectable()
export class ConfigService {
  get(key: string): string {
    return process.env[key] || '';
  }

  get databaseUrl(): string {
    return this.get('DATABASE_URL');
  }

  get redisHost(): string {
    return this.get('REDIS_HOST') || 'localhost';
  }

  get redisPort(): number {
    return parseInt(this.get('REDIS_PORT') || '6379', 10);
  }

  get port(): number {
    return parseInt(this.get('PORT') || '3000', 10);
  }
}
