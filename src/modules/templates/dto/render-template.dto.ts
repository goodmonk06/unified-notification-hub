import { IsString, IsNotEmpty, IsObject, IsOptional, IsUUID } from 'class-validator';

export class RenderTemplateDto {
  @IsUUID()
  @IsOptional()
  templateId?: string;

  @IsString()
  @IsOptional()
  templateName?: string;

  @IsString()
  @IsOptional()
  templateBody?: string; // For ad-hoc rendering without saving

  @IsObject()
  @IsNotEmpty()
  variables: Record<string, any>;
}
