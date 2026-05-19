import { IsString, IsOptional, IsNumber, IsUUID, IsEnum } from 'class-validator';
import { StockItemStatus } from '@prisma/client';

export class CreateRepairDto {
  @IsUUID()
  stockItemId!: string;

  @IsString()
  failureDescription!: string;

  @IsOptional()
  @IsNumber()
  estimatedCost?: number;

  @IsOptional()
  @IsString()
  technicianName?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CompleteRepairDto {
  @IsOptional()
  @IsNumber()
  actualCost?: number;

  @IsOptional()
  @IsString()
  resolution?: string;

  @IsOptional()
  @IsEnum(StockItemStatus)
  returnStatus?: StockItemStatus;
}
