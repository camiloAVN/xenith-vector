import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class TasksAggregatorService {
  constructor(private prisma: PrismaService) {}

  async getDashboard(tenantId: string, _dateRange: { from: Date; to: Date }) {
    const tasks = await this.prisma.task.findMany({
      where: { tenantId },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
        board: { select: { id: true, name: true } },
      },
    });

    const completedTasks = tasks.filter(t => t.completedAt !== null);
    const completionRate = tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 1000) / 10 : 0;
    const now = new Date();
    const overdueCount = tasks.filter(t => !t.completedAt && t.dueDate && t.dueDate < now).length;

    const byPriorityMap: Record<string, number> = {};
    for (const t of tasks) { byPriorityMap[t.priority] = (byPriorityMap[t.priority] ?? 0) + 1; }
    const tasksByPriority = Object.entries(byPriorityMap).map(([name, value]) => ({ name, value }));

    // productivity by user
    const userMap = new Map<string, { name: string; completed: number; total: number }>();
    for (const t of tasks) {
      if (t.assignedTo) {
        const key = t.assignedTo.id;
        if (!userMap.has(key)) userMap.set(key, { name: `${t.assignedTo.firstName} ${t.assignedTo.lastName}`, completed: 0, total: 0 });
        userMap.get(key)!.total++;
        if (t.completedAt) userMap.get(key)!.completed++;
      }
    }
    const productivityByUser = [...userMap.values()].sort((a, b) => b.completed - a.completed).slice(0, 10);

    // boards summary
    const boardMap = new Map<string, { name: string; total: number; completed: number }>();
    for (const t of tasks) {
      const key = t.board.id;
      if (!boardMap.has(key)) boardMap.set(key, { name: t.board.name, total: 0, completed: 0 });
      boardMap.get(key)!.total++;
      if (t.completedAt) boardMap.get(key)!.completed++;
    }
    const boardsSummary = [...boardMap.values()];

    return {
      totalTasks: tasks.length,
      completedTasks: completedTasks.length,
      completionRate,
      tasksByPriority,
      overdueCount,
      productivityByUser,
      boardsSummary,
    };
  }
}
