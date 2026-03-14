import { IsString, IsOptional, IsObject, IsDateString } from 'class-validator';

export class CreateCampaignDto {
  @IsString()
  name!: string;

  @IsString()
  templateId!: string;

  @IsOptional()
  @IsObject()
  segmentFilter?: Record<string, unknown>;

  @IsOptional()
  @IsDateString()
  scheduledAt?: string;
}
