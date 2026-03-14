import { IsString, IsOptional, IsDateString, IsEnum, IsNumber, IsPositive } from 'class-validator';

export enum EventTypeDto {
  WEDDING = 'WEDDING',
  CORPORATE = 'CORPORATE',
  CONCERT = 'CONCERT',
  SOCIAL = 'SOCIAL',
  CONFERENCE = 'CONFERENCE',
  EXHIBITION = 'EXHIBITION',
  OTHER = 'OTHER',
}

export class CreateEventDto {
  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(EventTypeDto)
  type?: string;

  @IsOptional()
  @IsString()
  contactId?: string;

  @IsOptional()
  @IsString()
  quoteId?: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsOptional()
  @IsDateString()
  setupDate?: string;

  @IsOptional()
  @IsDateString()
  teardownDate?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  budget?: number;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  assignedToId?: string;
}
