import { IsString, IsOptional } from 'class-validator';

export class CreateBoardDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  eventId?: string;
}

export class CreateColumnDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  sortOrder?: number;
}

export class ReorderColumnsDto {
  columnIds!: string[];
}
