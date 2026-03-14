import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { TemplatesService } from './templates.service';
import { CreateTemplateDto } from './dto/create-template.dto';
import { UpdateTemplateDto } from './dto/update-template.dto';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';

@RequireModule('email')
@UseGuards(ModuleGuard)
@Controller('email/templates')
export class TemplatesController {
  constructor(private readonly svc: TemplatesService) {}

  @Get()
  findAll(@CurrentTenantId() tenantId: string) {
    return this.svc.findAll(tenantId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findById(id, tenantId);
  }

  @Get(':id/preview')
  preview(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.preview(id, tenantId);
  }

  @Post()
  create(@Body() dto: CreateTemplateDto, @CurrentTenantId() tenantId: string) {
    return this.svc.create(dto, tenantId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTemplateDto, @CurrentTenantId() tenantId: string) {
    return this.svc.update(id, dto, tenantId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.delete(id, tenantId);
  }
}
