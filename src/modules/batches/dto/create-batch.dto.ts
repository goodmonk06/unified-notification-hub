import {
  IsString,
  IsOptional,
  IsUUID,
  IsArray,
  IsNotEmpty,
  IsObject,
} from 'class-validator';

export class CreateBatchDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsUUID()
  @IsOptional()
  groupId?: string; // Send to all channels in a group

  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  channelIds?: string[]; // Or send to specific channels

  @IsUUID()
  @IsOptional()
  templateId?: string;

  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsNotEmpty()
  message: string;

  @IsObject()
  @IsOptional()
  variables?: Record<string, any>; // For template rendering

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
