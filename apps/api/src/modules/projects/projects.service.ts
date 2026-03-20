import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateProjectDto, AddMemberDto } from './dto/create-project.dto';

const PROJECT_INCLUDE = {
  manager: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
  createdBy: { select: { id: true, firstName: true, lastName: true } },
  members: {
    include: {
      user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true } },
    },
    orderBy: { joinedAt: 'asc' as const },
  },
  _count: { select: { members: true } },
};

@Injectable()
export class ProjectsService {
  constructor(private prisma: PrismaService) {}

  findAll(tenantId: string, status?: string) {
    return this.prisma.project.findMany({
      where: {
        tenantId,
        ...(status ? { status: status as any } : {}),
      },
      include: PROJECT_INCLUDE,
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findById(id: string, tenantId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id, tenantId },
      include: PROJECT_INCLUDE,
    });
    if (!project) throw new NotFoundException('Proyecto no encontrado');
    return project;
  }

  findMyProjects(userId: string, tenantId: string) {
    return this.prisma.project.findMany({
      where: {
        tenantId,
        OR: [
          { managerId: userId },
          { members: { some: { userId } } },
        ],
      },
      include: PROJECT_INCLUDE,
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
    });
  }

  async create(dto: CreateProjectDto, tenantId: string, createdById: string) {
    return this.prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          tenantId,
          title: dto.title,
          description: dto.description,
          status: (dto.status as any) ?? 'PLANNING',
          priority: (dto.priority as any) ?? 'MEDIUM',
          budget: dto.budget ?? null,
          budgetSpent: dto.budgetSpent ?? null,
          startDate: dto.startDate ? new Date(dto.startDate) : null,
          dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
          color: dto.color ?? null,
          tags: dto.tags ?? [],
          notes: dto.notes ?? null,
          managerId: dto.managerId,
          createdById,
        },
      });

      // Add manager as MANAGER member automatically
      const memberIds = new Set<string>(dto.memberIds ?? []);
      memberIds.add(dto.managerId);

      await tx.projectMember.createMany({
        data: [...memberIds].map((userId) => ({
          projectId: project.id,
          userId,
          role: userId === dto.managerId ? 'MANAGER' : 'MEMBER',
        })),
        skipDuplicates: true,
      });

      return tx.project.findUnique({
        where: { id: project.id },
        include: PROJECT_INCLUDE,
      });
    });
  }

  async update(id: string, dto: Partial<CreateProjectDto>, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.project.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.status !== undefined && { status: dto.status as any }),
        ...(dto.priority !== undefined && { priority: dto.priority as any }),
        ...(dto.budget !== undefined && { budget: dto.budget }),
        ...(dto.budgetSpent !== undefined && { budgetSpent: dto.budgetSpent }),
        ...(dto.startDate !== undefined && { startDate: dto.startDate ? new Date(dto.startDate) : null }),
        ...(dto.dueDate !== undefined && { dueDate: dto.dueDate ? new Date(dto.dueDate) : null }),
        ...(dto.color !== undefined && { color: dto.color }),
        ...(dto.tags !== undefined && { tags: dto.tags }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
        ...(dto.managerId !== undefined && { managerId: dto.managerId }),
        ...(dto.status === 'COMPLETED' && { completedAt: new Date() }),
        ...(dto.status !== 'COMPLETED' && { completedAt: null }),
      },
      include: PROJECT_INCLUDE,
    });
  }

  async delete(id: string, tenantId: string, userId: string) {
    const project = await this.findById(id, tenantId);
    if (project.createdById !== userId && project.managerId !== userId) {
      throw new ForbiddenException('Solo el creador o jefe del proyecto puede eliminarlo');
    }
    return this.prisma.project.delete({ where: { id } });
  }

  async addMember(projectId: string, dto: AddMemberDto, tenantId: string) {
    await this.findById(projectId, tenantId);
    return this.prisma.projectMember.upsert({
      where: { projectId_userId: { projectId, userId: dto.userId } },
      create: { projectId, userId: dto.userId, role: (dto.role as any) ?? 'MEMBER' },
      update: { role: (dto.role as any) ?? 'MEMBER' },
      include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, email: true } } },
    });
  }

  async removeMember(projectId: string, userId: string, tenantId: string) {
    const project = await this.findById(projectId, tenantId);
    if (project.managerId === userId) {
      throw new ForbiddenException('No puedes eliminar al jefe del proyecto. Cambia el jefe primero.');
    }
    return this.prisma.projectMember.delete({
      where: { projectId_userId: { projectId, userId } },
    });
  }

  async getStats(tenantId: string) {
    const projects = await this.prisma.project.findMany({ where: { tenantId } });
    const now = new Date();
    const byStatus: Record<string, number> = {};
    const byPriority: Record<string, number> = {};
    let overdue = 0;
    for (const p of projects) {
      byStatus[p.status] = (byStatus[p.status] ?? 0) + 1;
      byPriority[p.priority] = (byPriority[p.priority] ?? 0) + 1;
      if (p.dueDate && p.dueDate < now && p.status !== 'COMPLETED' && p.status !== 'CANCELLED') overdue++;
    }
    return { total: projects.length, byStatus, byPriority, overdue };
  }
}
