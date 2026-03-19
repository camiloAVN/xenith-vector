import { IsString, IsOptional, IsEnum, IsNumber, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export enum ServiceCategoryDto {
  AUDIOVISUAL = 'AUDIOVISUAL',
  SONIDO = 'SONIDO',
  ILUMINACION = 'ILUMINACION',
  FOTOGRAFIA = 'FOTOGRAFIA',
  VIDEO = 'VIDEO',
  DECORACION = 'DECORACION',
  CATERING = 'CATERING',
  MUSICA = 'MUSICA',
  ENTRETENIMIENTO = 'ENTRETENIMIENTO',
  PROTOCOLO = 'PROTOCOLO',
  LOGISTICA = 'LOGISTICA',
  TRANSPORTE = 'TRANSPORTE',
  OTRO = 'OTRO',
}

export enum PriceUnitDto {
  PER_EVENT = 'PER_EVENT',
  PER_HOUR = 'PER_HOUR',
  PER_DAY = 'PER_DAY',
  PER_UNIT = 'PER_UNIT',
  PER_PERSON = 'PER_PERSON',
  PER_PACKAGE = 'PER_PACKAGE',
}

export class CreateServiceDto {
  @IsString() name!: string;
  @IsEnum(ServiceCategoryDto) category!: ServiceCategoryDto;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @Type(() => Number) @IsNumber() unitPrice?: number;
  @IsOptional() @IsEnum(PriceUnitDto) priceUnit?: PriceUnitDto;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) minDuration?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) maxDuration?: number;
  @IsOptional() @IsString() notes?: string;
}
