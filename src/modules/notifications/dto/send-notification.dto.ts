import { IsString, IsNotEmpty, IsOptional, IsObject, IsUUID } from 'class-validator';

export class SendNotificationDto {
  @IsString()
  @IsOptional()
  channelType?: string; // email, slack, discord, line, webhook

  @IsUUID()
  @IsOptional()
  channelId?: string;   // DBに登録済みのチャネルIDで指定する場合

  @IsUUID()
  @IsOptional()
  templateId?: string;  // Use a template instead of raw message

  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  message?: string;    // Optional if templateId is provided

  @IsObject()
  @IsOptional()
  variables?: Record<string, any>; // Template variables

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
