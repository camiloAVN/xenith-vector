import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { BoardsService } from './boards.service';
import { CreateBoardDto, CreateColumnDto, ReorderColumnsDto } from './dto/create-board.dto';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/jwt-payload.interface';

@RequireModule('tasks')
@UseGuards(ModuleGuard)
@Controller('boards')
export class BoardsController {
  constructor(private readonly svc: BoardsService) {}

  @Get()
  findAll(@CurrentTenantId() tenantId: string, @Query() filters: any) {
    return this.svc.findAll(tenantId, filters);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findById(id, tenantId);
  }

  @Post()
  create(@Body() dto: CreateBoardDto, @CurrentTenantId() tenantId: string, @CurrentUser() user: JwtPayload) {
    return this.svc.create(dto, tenantId, user.sub);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<CreateBoardDto>, @CurrentTenantId() tenantId: string) {
    return this.svc.update(id, dto, tenantId);
  }

  @Post(':id/archive')
  archive(@Param('id') id: string, @CurrentTenantId() tenantId: string) {
    return this.svc.archive(id, tenantId);
  }

  @Post(':id/columns')
  addColumn(@Param('id') id: string, @Body() dto: CreateColumnDto, @CurrentTenantId() tenantId: string) {
    return this.svc.addColumn(id, dto, tenantId);
  }

  @Patch(':id/columns/:columnId')
  updateColumn(@Param('id') id: string, @Param('columnId') columnId: string, @Body() dto: Partial<CreateColumnDto>) {
    return this.svc.updateColumn(id, columnId, dto);
  }

  @Delete(':id/columns/:columnId')
  removeColumn(@Param('id') id: string, @Param('columnId') columnId: string, @CurrentTenantId() tenantId: string) {
    return this.svc.removeColumn(id, columnId, tenantId);
  }

  @Post(':id/columns/reorder')
  reorderColumns(@Param('id') id: string, @Body() dto: ReorderColumnsDto) {
    return this.svc.reorderColumns(id, dto.columnIds);
  }
}
