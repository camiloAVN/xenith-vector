import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { CreateTaskDto, MoveTaskDto } from './dto/create-task.dto';

const TASK_INCLUDE = {
  assignedTo: { select: { id: true, firstName: true, lastName: true } },
  _count: { select: { comments: true } },
};

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string, tenantId: string) {
    const task = await this.prisma.task.findFirst({
      where: { id, tenantId },
      include: {
        ...TASK_INCLUDE,
        board: { select: { id: true, name: true } },
        column: { select: { id: true, name: true } },
        comments: {
          include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  findMyTasks(userId: string, tenantId: string) {
    return this.prisma.task.findMany({
      where: { tenantId, assignedToId: userId },
      include: { ...TASK_INCLUDE, board: { select: { id: true, name: true } }, column: { select: { name: true } } },
      orderBy: [{ priority: 'desc' }, { dueDate: 'asc' }],
    });
  }

  findOverdue(tenantId: string) {
    return this.prisma.task.findMany({
      where: { tenantId, dueDate: { lt: new Date() }, completedAt: null },
      include: TASK_INCLUDE,
      orderBy: { dueDate: 'asc' },
    });
  }

  create(dto: CreateTaskDto, tenantId: string, userId: string) {
    return this.prisma.task.create({
      data: {
        tenantId,
        boardId: dto.boardId,
        columnId: dto.columnId,
        title: dto.title,
        description: dto.description,
        assignedToId: dto.assignedToId,
        priority: (dto.priority as any) ?? 'MEDIUM',
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        sortOrder: dto.sortOrder ?? 0,
        checklistItems: dto.checklistItems ?? [],
        tags: dto.tags ?? [],
        createdById: userId,
      },
      include: TASK_INCLUDE,
    });
  }

  async update(id: string, dto: Partial<CreateTaskDto>, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.task.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.assignedToId !== undefined && { assignedToId: dto.assignedToId }),
        ...(dto.priority !== undefined && { priority: dto.priority as any }),
        ...(dto.dueDate !== undefined && { dueDate: dto.dueDate ? new Date(dto.dueDate) : null }),
        ...(dto.checklistItems !== undefined && { checklistItems: dto.checklistItems }),
        ...(dto.tags !== undefined && { tags: dto.tags }),
      },
      include: TASK_INCLUDE,
    });
  }

  async moveToColumn(id: string, dto: MoveTaskDto, tenantId: string) {
    const task = await this.findById(id, tenantId);

    // Check if destination column is the last one (auto-complete)
    const columns = await this.prisma.boardColumn.findMany({
      where: { boardId: task.boardId },
      orderBy: { sortOrder: 'asc' },
    });
    const lastColumn = columns[columns.length - 1];
    const isLastColumn = lastColumn?.id === dto.columnId;
    const completedAt = isLastColumn ? (task.completedAt ?? new Date()) : null;

    return this.prisma.task.update({
      where: { id },
      data: {
        columnId: dto.columnId,
        sortOrder: dto.sortOrder ?? 0,
        completedAt,
      },
      include: TASK_INCLUDE,
    });
  }

  async toggleChecklistItem(taskId: string, checklistItemId: string, tenantId: string) {
    const task = await this.findById(taskId, tenantId);
    const items = task.checklistItems as { id: string; text: string; completed: boolean }[];
    const updated = items.map((item) =>
      item.id === checklistItemId ? { ...item, completed: !item.completed } : item,
    );
    return this.prisma.task.update({ where: { id: taskId }, data: { checklistItems: updated }, include: TASK_INCLUDE });
  }

  async getStats(tenantId: string) {
    const tasks = await this.prisma.task.findMany({ where: { tenantId } });
    const now = new Date();
    const byPriority: Record<string, number> = {};
    let completed = 0;
    let overdue = 0;
    for (const t of tasks) {
      byPriority[t.priority] = (byPriority[t.priority] ?? 0) + 1;
      if (t.completedAt) completed++;
      if (t.dueDate && t.dueDate < now && !t.completedAt) overdue++;
    }
    return { total: tasks.length, completed, overdue, byPriority };
  }
}
