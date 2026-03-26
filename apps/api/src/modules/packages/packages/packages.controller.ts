import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { PackagesService } from './packages.service';
import { CreatePackageDto, CreatePackageItemDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/jwt-payload.interface';

@RequireModule('paquetes')
@UseGuards(ModuleGuard)
@Controller('packages')
export class PackagesController {
  constructor(private readonly svc: PackagesService) {}

  @Get('stats')
  getStats(@CurrentTenantId() tenantId: string) {
    return this.svc.getStats(tenantId);
  }

  @Get()
  findAll(@CurrentTenantId() tenantId: string, @Query() filters: any) {
    return this.svc.findAll(tenantId, filters);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findById(id, tenantId);
  }

  @Post()
  create(@Body() dto: CreatePackageDto, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.create(dto, tenantId, user.sub);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePackageDto, @CurrentTenantId() tenantId: string) {
    return this.svc.update(id, dto, tenantId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.remove(id, tenantId);
  }

  @Post(':id/items')
  addItem(
    @Param('id') id: string,
    @Body() dto: CreatePackageItemDto,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.addItem(id, dto, tenantId);
  }

  @Patch(':id/items/:itemId')
  updateItem(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @Body() dto: Partial<CreatePackageItemDto>,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.updateItem(id, itemId, dto, tenantId);
  }

  @Delete(':id/items/:itemId')
  removeItem(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.removeItem(id, itemId, tenantId);
  }
}
