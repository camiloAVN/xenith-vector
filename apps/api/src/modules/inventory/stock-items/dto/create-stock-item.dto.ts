import { IsString, IsOptional, IsUUID, IsEnum, IsDateString } from 'class-validator';
import { ItemCondition } from '@prisma/client';

export class CreateStockItemDto {
  @IsUUID()
  productId!: string;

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
  @IsString()
  notes?: string;

  @IsOptional()
  @IsDateString()
  acquiredAt?: string;
}
