import { Controller, Get, Post, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { CommentsService } from './comments.service';
import { ModuleGuard } from '../../../common/guards/module.guard';
import { RequireModule } from '../../../common/decorators/require-module.decorator';
import { CurrentTenantId } from '../../../common/decorators/current-tenant-id.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../../common/types/jwt-payload.interface';
import { IsString } from 'class-validator';

class CreateCommentDto {
  @IsString()
  content!: string;
}

@RequireModule('tasks')
@UseGuards(ModuleGuard)
@Controller('tasks/:taskId/comments')
export class CommentsController {
  constructor(private readonly svc: CommentsService) {}

  @Get()
  findAll(@Param('taskId') taskId: string, @CurrentTenantId() tenantId: string) {
    return this.svc.findByTask(taskId, tenantId);
  }

  @Post()
  create(
    @Param('taskId') taskId: string,
    @Body() dto: CreateCommentDto,
    @CurrentUser() user: JwtPayload,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.create(taskId, dto.content, user.sub, tenantId);
  }

  @Delete(':commentId')
  remove(
    @Param('commentId') commentId: string,
    @CurrentUser() user: JwtPayload,
    @CurrentTenantId() tenantId: string,
  ) {
    return this.svc.delete(commentId, user.sub, tenantId);
  }
}
