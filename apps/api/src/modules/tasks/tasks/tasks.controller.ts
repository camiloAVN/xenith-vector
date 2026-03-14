import { Controller, Get, Post, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto, MoveTaskDto } from './dto/create-task.dto';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/jwt-payload.interface';

@RequireModule('tasks')
@UseGuards(ModuleGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly svc: TasksService) {}

  @Get('my')
  myTasks(@CurrentUser() user: JwtPayload, @CurrentTenantId() tenantId: string) {
    return this.svc.findMyTasks(user.sub, tenantId);
  }

  @Get('overdue')
  overdue(@CurrentTenantId() tenantId: string) {
    return this.svc.findOverdue(tenantId);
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
  create(@Body() dto: CreateTaskDto, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.create(dto, tenantId, user.sub);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<CreateTaskDto>, @CurrentTenantId() tenantId: string) {
    return this.svc.update(id, dto, tenantId);
  }

  @Post(':id/move')
  move(@Param('id') id: string, @Body() dto: MoveTaskDto, @CurrentTenantId() tenantId: string) {
    return this.svc.moveToColumn(id, dto, tenantId);
  }

  @Post(':id/checklist/:itemId/toggle')
  toggleChecklist(@Param('id') id: string, @Param('itemId') itemId: string, @CurrentTenantId() tenantId: string) {
    return this.svc.toggleChecklistItem(id, itemId, tenantId);
  }
}
