import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CompaniesService } from './companies.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { ModuleGuard } from '../../../common/guards/module.guard';

@Controller('companies')
@RequireModule('crm')
@UseGuards(ModuleGuard)
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  findAll(
    @CurrentTenantId() tenantId: string,
    @Query('search') search?: string,
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '20',
  ) {
    return this.companiesService.findAll(tenantId, {
      search,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
  }

  @Get(':id')
  findById(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.companiesService.findById(id, tenantId);
  }

  @Post()
  create(@Body() dto: CreateCompanyDto, @CurrentTenantId() tenantId: string) {
    return this.companiesService.create(dto, tenantId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCompanyDto, @CurrentTenantId() tenantId: string) {
    return this.companiesService.update(id, dto, tenantId);
  }

  @Delete(':id')
  delete(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.companiesService.delete(id, tenantId);
  }
}
