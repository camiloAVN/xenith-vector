import { IsEmail, IsEnum, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { TenantPlan } from '@prisma/client';

export class SignupDto {
  @IsString()
  @IsNotEmpty()
  companyName!: string;

  @IsString()
  @IsNotEmpty()
  slug!: string;

  @IsEnum(TenantPlan)
  plan!: TenantPlan;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @IsNotEmpty()
  firstName!: string;

  @IsString()
  @IsNotEmpty()
  lastName!: string;
}
