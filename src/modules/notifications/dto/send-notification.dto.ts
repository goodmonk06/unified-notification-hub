import { IsString, IsNotEmpty, IsOptional, IsObject, IsUUID } from 'class-validator';

export class SendNotificationDto {
  @IsString()
  @IsOptional()
  channelType?: string; // email, slack, discord, line, webhook

  @IsUUID()
  @IsOptional()
  channelId?: string;   // DBに登録済みのチャネルIDで指定する場合

  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsNotEmpty()
  message: string;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
