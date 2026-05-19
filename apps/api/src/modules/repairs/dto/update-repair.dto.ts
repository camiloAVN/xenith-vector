import { IsOptional, IsString, IsNumber, IsEnum } from 'class-validator';
import { RepairStatus } from '@prisma/client';

export class UpdateRepairDto {
  @IsOptional()
  @IsString()
  failureDescription?: string;

  @IsOptional()
  @IsNumber()
  estimatedCost?: number;

  @IsOptional()
  @IsNumber()
  actualCost?: number;

  @IsOptional()
  @IsString()
  technicianName?: string;

  @IsOptional()
  @IsString()
  resolution?: string;

  @IsOptional()
  @IsEnum(RepairStatus)
  status?: RepairStatus;
}
