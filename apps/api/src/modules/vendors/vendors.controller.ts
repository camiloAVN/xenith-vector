import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common'
import { VendorsService } from './vendors.service'
import { CreateVendorDto } from './dto/create-vendor.dto'
import { UpdateVendorDto } from './dto/update-vendor.dto'
import { CreateVendorServiceDto } from './dto/create-vendor-service.dto'
import { UpdateVendorServiceDto } from './dto/update-vendor-service.dto'
import { ModuleGuard } from '../../common/guards/module.guard'
import { RequireModule } from '../../common/decorators/require-module.decorator'
import { CurrentTenantId } from '../../common/decorators/current-tenant-id.decorator'

@RequireModule('terceros')
@UseGuards(ModuleGuard)
@Controller('vendors')
export class VendorsController {
  constructor(private readonly svc: VendorsService) {}

  @Get()
  findAll(
    @CurrentTenantId() tenantId: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
  ) {
    return this.svc.findAll(tenantId, search, page ? parseInt(page) : 1)
  }

  // IMPORTANT: defined BEFORE :id routes to avoid being shadowed
  @Get('services')
  findAllServices(
    @CurrentTenantId() tenantId: string,
    @Query('category') category?: string,
  ) {
    return this.svc.findAllServices(tenantId, category)
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findById(id, tenantId)
  }

  @Post()
  create(@Body() dto: CreateVendorDto, @CurrentTenantId() tenantId: string) {
    return this.svc.create(dto, tenantId)
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateVendorDto,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.update(id, dto, tenantId)
  }

  @Post(':id/deactivate')
  deactivate(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.deactivate(id, tenantId)
  }

  @Post(':id/services')
  createService(
    @Param('id') vendorId: string,
    @Body() dto: CreateVendorServiceDto,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.createService(vendorId, dto, tenantId)
  }

  @Patch(':id/services/:serviceId')
  updateService(
    @Param('serviceId') serviceId: string,
    @Body() dto: UpdateVendorServiceDto,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.updateService(serviceId, dto, tenantId)
  }

  @Delete(':id/services/:serviceId')
  deleteService(
    @Param('serviceId') serviceId: string,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.deleteService(serviceId, tenantId)
  }
}
