import { PartialType } from '@nestjs/mapped-types'
import { CreateVendorServiceDto } from './create-vendor-service.dto'

export class UpdateVendorServiceDto extends PartialType(CreateVendorServiceDto) {}
