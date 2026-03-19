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
} from '@nestjs/common';
import { ServicesService } from './services.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { ModuleGuard } from '../../common/guards/module.guard';
import { RequireModule } from '../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../common/decorators/current-tenant-id.decorator';

@RequireModule('servicios')
@UseGuards(ModuleGuard)
@Controller('services')
export class ServicesController {
  constructor(private readonly svc: ServicesService) {}

  @Get('stats')
  getStats(@CurrentTenantId() tenantId: string) {
    return this.svc.getStats(tenantId);
  }

  @Get()
  findAll(@CurrentTenantId() tenantId: string, @Query() filters: Record<string, string>) {
    return this.svc.findAll(tenantId, filters);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findById(id, tenantId);
  }

  @Post()
  create(@Body() dto: CreateServiceDto, @CurrentTenantId() tenantId: string) {
    return this.svc.create(dto, tenantId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateServiceDto,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.update(id, dto, tenantId);
  }

  @Post(':id/toggle')
  toggle(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.toggleActive(id, tenantId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.remove(id, tenantId);
  }
}
