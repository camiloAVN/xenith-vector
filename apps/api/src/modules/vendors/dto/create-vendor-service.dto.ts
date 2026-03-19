import { IsEnum, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator'
import { VendorCategory, PriceUnit } from '@prisma/client'
import { Type } from 'class-transformer'

export class CreateVendorServiceDto {
  @IsString() @MinLength(2)
  name!: string

  @IsOptional() @IsEnum(VendorCategory)
  category?: VendorCategory

  @IsOptional() @IsString()
  description?: string

  @IsOptional() @Type(() => Number) @IsNumber() @Min(0)
  unitPrice?: number

  @IsOptional() @IsEnum(PriceUnit)
  priceUnit?: PriceUnit
}
