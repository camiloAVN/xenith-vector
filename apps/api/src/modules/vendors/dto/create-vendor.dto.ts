import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator'
import { LegalType, TaxRegime } from '@prisma/client'

export class CreateVendorDto {
  @IsString() @MinLength(2)
  businessName!: string

  @IsOptional() @IsString()
  tradeName?: string

  @IsOptional() @IsString()
  nit?: string

  @IsOptional() @IsEnum(LegalType)
  legalType?: LegalType

  @IsOptional() @IsEnum(TaxRegime)
  taxRegime?: TaxRegime

  @IsString() @MinLength(2)
  contactName!: string

  @IsOptional() @IsString()
  contactPhone?: string

  @IsOptional() @IsString()
  contactPhone2?: string

  @IsOptional() @IsString()
  contactEmail?: string

  @IsOptional() @IsString()
  whatsapp?: string

  @IsOptional() @IsString()
  address?: string

  @IsOptional() @IsString()
  city?: string

  @IsOptional() @IsString()
  department?: string

  @IsOptional() @IsString()
  website?: string

  @IsOptional() @IsString()
  bankName?: string

  @IsOptional() @IsString()
  bankAccountType?: string

  @IsOptional() @IsString()
  bankAccountNumber?: string

  @IsOptional() @IsString()
  notes?: string
}
