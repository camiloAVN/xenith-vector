import {
  IsString,
  IsOptional,
  IsArray,
  IsEnum,
  IsInt,
  IsNumber,
  IsUUID,
  Min,
  ValidateNested,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum PackageItemTypeDto {
  PRODUCT = 'PRODUCT',
  SERVICE = 'SERVICE',
  CUSTOM = 'CUSTOM',
}

export class CreatePackageItemDto {
  @IsEnum(PackageItemTypeDto)
  type!: PackageItemTypeDto;

  @IsOptional()
  @IsUUID()
  productId?: string;

  @IsOptional()
  @IsUUID()
  serviceId?: string;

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
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreatePackageDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePackageItemDto)
  items?: CreatePackageItemDto[];
}
