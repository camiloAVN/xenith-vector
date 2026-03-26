import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class CreateChecklistFromQuoteDto {
  @IsOptional()
  @IsString()
  notes?: string;
}

export class ToggleItemDto {
  @IsBoolean()
  isChecked!: boolean;
}
