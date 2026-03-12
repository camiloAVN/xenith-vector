import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ContactSource } from '@prisma/client';
import { ContactsService } from './contacts.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { ModuleGuard } from '../../../common/guards/module.guard';

@Controller('contacts')
@RequireModule('crm')
@UseGuards(ModuleGuard)
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Get()
  findAll(
    @CurrentTenantId() tenantId: string,
    @Query('search') search?: string,
    @Query('companyId') companyId?: string,
    @Query('source') source?: ContactSource,
    @Query('isActive') isActive?: string,
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '20',
  ) {
    return this.contactsService.findAll(tenantId, {
      search, companyId, source, isActive,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
  }

  @Get(':id')
  findById(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.contactsService.findById(id, tenantId);
  }

  @Post()
  create(@Body() dto: CreateContactDto, @CurrentTenantId() tenantId: string) {
    return this.contactsService.create(dto, tenantId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateContactDto, @CurrentTenantId() tenantId: string) {
    return this.contactsService.update(id, dto, tenantId);
  }

  @Post(':id/deactivate')
  deactivate(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.contactsService.deactivate(id, tenantId);
  }
}
