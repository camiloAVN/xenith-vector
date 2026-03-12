import { LeadStage } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class UpdateLeadStageDto {
  @IsEnum(LeadStage)
  stage!: LeadStage;

  @IsOptional()
  @IsString()
  lostReason?: string;
}
