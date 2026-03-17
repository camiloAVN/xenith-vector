import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { TenantService } from './tenant.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto';
import { SuperAdminOnly } from '../../common/decorators/super-admin-only.decorator';

@Controller('tenants')
@SuperAdminOnly()
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @Get()
  findAll() {
    return this.tenantService.findAll();
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.tenantService.findById(id);
  }

  @Post()
  create(@Body() dto: CreateTenantDto) {
    return this.tenantService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTenantDto) {
    return this.tenantService.update(id, dto);
  }

  @Post(':id/suspend')
  suspend(@Param('id') id: string) {
    return this.tenantService.suspend(id);
  }

  @Post(':id/reactivate')
  reactivate(@Param('id') id: string) {
    return this.tenantService.reactivate(id);
  }

  @Post(':id/set-owner/:userId')
  setOwner(@Param('id') id: string, @Param('userId') userId: string) {
    return this.tenantService.setOwner(id, userId);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.tenantService.delete(id);
  }

  @Get(':id/admin-user')
  getAdminUser(@Param('id') id: string) {
    return this.tenantService.getAdminUser(id);
  }

  @Patch(':id/admin-user/:userId')
  updateAdminUser(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateAdminUserDto,
  ) {
    return this.tenantService.updateAdminUser(id, userId, dto);
  }
}
