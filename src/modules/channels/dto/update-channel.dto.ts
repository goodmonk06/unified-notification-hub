import { IsString, IsObject, IsBoolean, IsOptional, IsEnum } from 'class-validator';
import { ChannelType } from '../../../channels/channel.interface';

export class UpdateChannelDto {
  @IsEnum(ChannelType)
  @IsOptional()
  type?: ChannelType;

  @IsString()
  @IsOptional()
  name?: string;

  @IsObject()
  @IsOptional()
  config?: Record<string, any>;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
