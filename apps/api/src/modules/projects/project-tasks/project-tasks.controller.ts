import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ProjectTasksService } from './project-tasks.service';
import {
  CreateProjectTaskDto,
  UpdateProjectTaskDto,
  MoveProjectTaskDto,
} from './dto/create-project-task.dto';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { ModuleGuard } from '../../../common/guards/module.guard';

@Controller()
@RequireModule('proyectos')
@UseGuards(ModuleGuard)
export class ProjectTasksController {
  constructor(private readonly service: ProjectTasksService) {}

  // ─── Nested under /projects/:projectId/tasks ────────────────────────────────

  @Get('projects/:projectId/tasks')
  findByProject(
    @Param('projectId') projectId: string,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.service.findByProject(projectId, tenantId);
  }

  @Get('projects/:projectId/tasks/stats')
  getStats(
    @Param('projectId') projectId: string,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.service.getStats(projectId, tenantId);
  }

  @Post('projects/:projectId/tasks')
  create(
    @Param('projectId') projectId: string,
    @Body() dto: CreateProjectTaskDto,
    @CurrentTenantId() tenantId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.service.create(projectId, dto, tenantId, userId);
  }

  // ─── Standalone /project-tasks/:id ──────────────────────────────────────────

  @Get('project-tasks/my')
  getMyTasks(
    @CurrentUser('sub') userId: string,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.service.findMyTasks(userId, tenantId);
  }

  @Get('project-tasks/:id')
  findOne(
    @Param('id') id: string,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.service.findById(id, tenantId);
  }

  @Patch('project-tasks/:id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProjectTaskDto,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.service.update(id, dto, tenantId);
  }

  @Patch('project-tasks/:id/move')
  move(
    @Param('id') id: string,
    @Body() dto: MoveProjectTaskDto,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.service.move(id, dto, tenantId);
  }

  @Delete('project-tasks/:id')
  delete(
    @Param('id') id: string,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.service.delete(id, tenantId);
  }
}
