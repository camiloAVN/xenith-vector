import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import {
  CreateProjectTaskDto,
  UpdateProjectTaskDto,
  MoveProjectTaskDto,
} from './dto/create-project-task.dto';

const TASK_INCLUDE = {
  assignee: {
    select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true },
  },
  reporter: {
    select: { id: true, firstName: true, lastName: true },
  },
  project: {
    select: { id: true, title: true, color: true },
  },
};

@Injectable()
export class ProjectTasksService {
  constructor(private prisma: PrismaService) {}

  findByProject(projectId: string, tenantId: string) {
    return this.prisma.projectTask.findMany({
      where: { projectId, tenantId },
      include: TASK_INCLUDE,
      orderBy: [{ status: 'asc' }, { position: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async findById(id: string, tenantId: string) {
    const task = await this.prisma.projectTask.findFirst({
      where: { id, tenantId },
      include: TASK_INCLUDE,
    });
    if (!task) throw new NotFoundException('Tarea no encontrada');
    return task;
  }

  findMyTasks(userId: string, tenantId: string) {
    return this.prisma.projectTask.findMany({
      where: { assigneeId: userId, tenantId, status: { not: 'DONE' } },
      include: TASK_INCLUDE,
      orderBy: [
        { priority: 'desc' },
        { dueDate: 'asc' },
        { createdAt: 'asc' },
      ],
    });
  }

  async create(
    projectId: string,
    dto: CreateProjectTaskDto,
    tenantId: string,
    reporterId: string,
  ) {
    const maxPos = await this.prisma.projectTask.aggregate({
      where: { projectId, tenantId, status: (dto.status as any) ?? 'BACKLOG' },
      _max: { position: true },
    });
    const position = dto.position ?? (maxPos._max.position ?? -1) + 1;

    return this.prisma.projectTask.create({
      data: {
        tenantId,
        projectId,
        title: dto.title,
        description: dto.description,
        status: (dto.status as any) ?? 'BACKLOG',
        priority: (dto.priority as any) ?? 'MEDIUM',
        position,
        assigneeId: dto.assigneeId ?? null,
        reporterId,
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        tags: dto.tags ?? [],
        notes: dto.notes,
      },
      include: TASK_INCLUDE,
    });
  }

  async update(id: string, dto: UpdateProjectTaskDto, tenantId: string) {
    await this.findById(id, tenantId);
    const completedAt =
      dto.status === 'DONE'
        ? new Date()
        : dto.status !== undefined
          ? null
          : undefined;

    return this.prisma.projectTask.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.status !== undefined && { status: dto.status as any }),
        ...(dto.priority !== undefined && { priority: dto.priority as any }),
        ...(dto.assigneeId !== undefined && { assigneeId: dto.assigneeId }),
        ...(dto.startDate !== undefined && {
          startDate: dto.startDate ? new Date(dto.startDate) : null,
        }),
        ...(dto.dueDate !== undefined && {
          dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        }),
        ...(dto.position !== undefined && { position: dto.position }),
        ...(dto.tags !== undefined && { tags: dto.tags }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
        ...(completedAt !== undefined && { completedAt }),
      },
      include: TASK_INCLUDE,
    });
  }

  async move(id: string, dto: MoveProjectTaskDto, tenantId: string) {
    await this.findById(id, tenantId);
    const completedAt = dto.status === 'DONE' ? new Date() : null;
    return this.prisma.projectTask.update({
      where: { id },
      data: {
        status: dto.status as any,
        position: dto.position ?? 0,
        completedAt,
      },
      include: TASK_INCLUDE,
    });
  }

  async delete(id: string, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.projectTask.delete({ where: { id } });
  }

  async getStats(projectId: string, tenantId: string) {
    const tasks = await this.prisma.projectTask.findMany({
      where: { projectId, tenantId },
      select: { status: true, priority: true, dueDate: true },
    });
    const now = new Date();
    const byStatus: Record<string, number> = {};
    const byPriority: Record<string, number> = {};
    let overdue = 0;
    for (const t of tasks) {
      byStatus[t.status] = (byStatus[t.status] ?? 0) + 1;
      byPriority[t.priority] = (byPriority[t.priority] ?? 0) + 1;
      if (t.dueDate && t.dueDate < now && t.status !== 'DONE') overdue++;
    }
    return { total: tasks.length, byStatus, byPriority, overdue };
  }
}
