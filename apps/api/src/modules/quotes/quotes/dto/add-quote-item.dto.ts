import { IsString, IsOptional, IsUUID, IsNumber, Min, Max, IsEnum, IsInt } from 'class-validator';
import { QuoteItemType } from '@prisma/client';

export class AddQuoteItemDto {
  @IsEnum(QuoteItemType)
  type!: QuoteItemType;

  @IsOptional()
  @IsUUID()
  productId?: string;

  @IsOptional()
  @IsUUID()
  vendorServiceId?: string;

  @IsOptional()
  @IsUUID()
  vendorId?: string;

  @IsString()
  description!: string;

  @IsInt()
  @Min(1)
  quantity!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  days?: number;

  @IsNumber()
  @Min(0)
  unitPrice!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  discount?: number;
}

export class RejectQuoteDto {
  @IsOptional()
  @IsString()
  reason?: string;
}

export class ReorderItemsDto {
  @IsString({ each: true })
  itemIds!: string[];
}
