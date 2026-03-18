import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CurrentTenantId } from '../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/types/jwt-payload.interface';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Own profile endpoints — must be defined before :id to avoid route conflicts
  @Get('me')
  getMe(@CurrentUser() user: JwtPayload) {
    return this.usersService.getMe(user.sub);
  }

  @Patch('me/password')
  changePassword(@CurrentUser() user: JwtPayload, @Body() dto: ChangePasswordDto) {
    return this.usersService.changePassword(user.sub, dto);
  }

  @Patch('me/theme')
  updateTheme(@CurrentUser() user: JwtPayload, @Body() body: { theme: string }) {
    return this.usersService.updateTheme(user.sub, body.theme);
  }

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
    @CurrentUser() caller: JwtPayload,
  ) {
    return this.usersService.update(id, dto, tenantId, caller.sub, caller.isSuperAdmin);
  }

  @Post(':id/deactivate')
  deactivate(
    @Param('id') id: string,
    @CurrentTenantId() tenantId: string,
    @CurrentUser() caller: JwtPayload,
  ) {
    return this.usersService.deactivate(id, tenantId, caller.sub, caller.isSuperAdmin);
  }
}
