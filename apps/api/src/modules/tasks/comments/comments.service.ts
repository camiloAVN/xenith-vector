import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class CommentsService {
  constructor(private prisma: PrismaService) {}

  findByTask(taskId: string, tenantId: string) {
    return this.prisma.taskComment.findMany({
      where: { taskId, tenantId },
      include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  create(taskId: string, content: string, userId: string, tenantId: string) {
    return this.prisma.taskComment.create({
      data: { tenantId, taskId, userId, content },
      include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
    });
  }

  async delete(id: string, userId: string, tenantId: string) {
    const comment = await this.prisma.taskComment.findFirst({ where: { id, tenantId } });
    if (!comment) return { success: false };
    if (comment.userId !== userId) throw new ForbiddenException('Only the author can delete this comment');
    await this.prisma.taskComment.delete({ where: { id } });
    return { success: true };
  }
}
