import { Module } from '@nestjs/common';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';
import { ProjectTasksController } from './project-tasks/project-tasks.controller';
import { ProjectTasksService } from './project-tasks/project-tasks.service';

@Module({
  controllers: [ProjectsController, ProjectTasksController],
  providers: [ProjectsService, ProjectTasksService],
  exports: [ProjectsService, ProjectTasksService],
})
export class ProjectsModule {}
