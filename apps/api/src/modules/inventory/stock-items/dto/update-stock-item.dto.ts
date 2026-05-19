import { IsString, IsOptional, IsUUID, IsEnum } from 'class-validator';
import { ItemCondition, StockItemStatus } from '@prisma/client';

export class UpdateStockItemDto {
  @IsOptional()
  @IsString()
  serialNumber?: string;

  @IsOptional()
  @IsString()
  barcode?: string;

  @IsOptional()
  @IsUUID()
  locationId?: string;

  @IsOptional()
  @IsEnum(ItemCondition)
  condition?: ItemCondition;

  @IsOptional()
  @IsEnum(StockItemStatus)
  status?: StockItemStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}
