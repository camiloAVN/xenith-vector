import {
  Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards,
} from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { CreateProjectDto, AddMemberDto } from './dto/create-project.dto';
import { ModuleGuard } from '../../common/guards/module.guard';
import { RequireModule } from '../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../common/types/jwt-payload.interface';

@RequireModule('proyectos')
@UseGuards(ModuleGuard)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly svc: ProjectsService) {}

  @Get()
  findAll(
    @CurrentTenantId() tenantId: string,
    @Query('status') status?: string,
  ) {
    return this.svc.findAll(tenantId, status);
  }

  @Get('my')
  myProjects(@CurrentUser() user: JwtPayload, @CurrentTenantId() tenantId: string) {
    return this.svc.findMyProjects(user.sub, tenantId);
  }

  @Get('stats')
  stats(@CurrentTenantId() tenantId: string) {
    return this.svc.getStats(tenantId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findById(id, tenantId);
  }

  @Post()
  create(
    @Body() dto: CreateProjectDto,
    @CurrentTenantId() tenantId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.svc.create(dto, tenantId, user.sub);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: Partial<CreateProjectDto>,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.update(id, dto, tenantId);
  }

  @Delete(':id')
  delete(
    @Param('id') id: string,
    @CurrentTenantId() tenantId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.svc.delete(id, tenantId, user.sub);
  }

  @Post(':id/members')
  addMember(
    @Param('id') id: string,
    @Body() dto: AddMemberDto,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.addMember(id, dto, tenantId);
  }

  @Delete(':id/members/:userId')
  removeMember(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.removeMember(id, userId, tenantId);
  }
}
