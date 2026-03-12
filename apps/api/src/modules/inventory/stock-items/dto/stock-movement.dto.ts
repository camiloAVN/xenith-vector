import { IsArray, IsUUID, IsOptional, IsString, IsInt, Min } from 'class-validator';

export class CheckOutDto {
  @IsArray()
  @IsUUID('all', { each: true })
  itemIds!: string[];

  @IsOptional()
  @IsString()
  eventReference?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsUUID()
  fromLocationId?: string;
}

export class CheckInDto {
  @IsArray()
  @IsUUID('all', { each: true })
  itemIds!: string[];

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsUUID()
  toLocationId?: string;
}

export class BulkCreateDto {
  @IsUUID()
  productId!: string;

  @IsInt()
  @Min(1)
  quantity!: number;

  @IsOptional()
  @IsUUID()
  locationId?: string;
}

export class MaintenanceDto {
  @IsOptional()
  @IsString()
  notes?: string;
}
