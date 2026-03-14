import { Module } from '@nestjs/common';
import { BoardsController } from './boards/boards.controller';
import { BoardsService } from './boards/boards.service';
import { TasksController } from './tasks/tasks.controller';
import { TasksService } from './tasks/tasks.service';
import { CommentsController } from './comments/comments.controller';
import { CommentsService } from './comments/comments.service';

@Module({
  controllers: [BoardsController, TasksController, CommentsController],
  providers: [BoardsService, TasksService, CommentsService],
  exports: [BoardsService, TasksService],
})
export class TasksModule {}
