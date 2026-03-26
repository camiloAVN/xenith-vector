import { IsOptional, IsString } from 'class-validator';

export class UpdatePdfTemplateDto {
  @IsOptional()
  @IsString()
  logoBase64?: string;

  @IsOptional()
  @IsString()
  primaryColor?: string;

  @IsOptional()
  @IsString()
  companyName?: string;

  @IsOptional()
  @IsString()
  tagline?: string;
}
