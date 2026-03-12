import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CurrentTenantId } from '../../common/decorators/current-tenant-id.decorator';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll(@CurrentTenantId() tenantId: string) {
    return this.usersService.findAllByTenant(tenantId);
  }

  @Get(':id')
  findById(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.usersService.findById(id, tenantId);
  }

  @Post()
  create(@Body() dto: CreateUserDto, @CurrentTenantId() tenantId: string) {
    return this.usersService.create(dto, tenantId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.usersService.update(id, dto, tenantId);
  }

  @Post(':id/deactivate')
  deactivate(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.usersService.deactivate(id, tenantId);
  }
}
