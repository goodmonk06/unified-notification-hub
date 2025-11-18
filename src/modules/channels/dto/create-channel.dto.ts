import { IsString, IsNotEmpty, IsObject, IsBoolean, IsOptional, IsEnum } from 'class-validator';
import { ChannelType } from '../../../channels/channel.interface';

export class CreateChannelDto {
  @IsEnum(ChannelType)
  @IsNotEmpty()
  type: ChannelType;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsObject()
  @IsNotEmpty()
  config: Record<string, any>;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
