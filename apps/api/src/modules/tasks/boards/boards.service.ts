import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { CreateBoardDto, CreateColumnDto } from './dto/create-board.dto';

const DEFAULT_COLUMNS = [
  { name: 'Por Hacer', color: '#64748B', sortOrder: 0 },
  { name: 'En Proceso', color: '#F59E0B', sortOrder: 1 },
  { name: 'Revisión', color: '#6366F1', sortOrder: 2 },
  { name: 'Completado', color: '#10B981', sortOrder: 3 },
];

@Injectable()
export class BoardsService {
  constructor(private prisma: PrismaService) {}

  findAll(tenantId: string, filters: { archived?: string; eventId?: string }) {
    const isArchived = filters.archived === 'true';
    return this.prisma.board.findMany({
      where: {
        tenantId,
        isArchived,
        ...(filters.eventId && { eventId: filters.eventId }),
      },
      include: {
        event: { select: { title: true, type: true } },
        _count: { select: { tasks: true } },
        columns: { orderBy: { sortOrder: 'asc' }, take: 1 },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string, tenantId: string) {
    const board = await this.prisma.board.findFirst({
      where: { id, tenantId },
      include: {
        event: { select: { id: true, title: true, type: true } },
        columns: {
          orderBy: { sortOrder: 'asc' },
          include: {
            tasks: {
              orderBy: { sortOrder: 'asc' },
              include: {
                assignedTo: { select: { id: true, firstName: true, lastName: true } },
                _count: { select: { comments: true } },
              },
            },
          },
        },
      },
    });
    if (!board) throw new NotFoundException('Board not found');
    return board;
  }

  async create(dto: CreateBoardDto, tenantId: string, userId: string) {
    const board = await this.prisma.board.create({
      data: {
        tenantId,
        name: dto.name,
        description: dto.description,
        eventId: dto.eventId,
        createdById: userId,
      },
    });

    for (const col of DEFAULT_COLUMNS) {
      await this.prisma.boardColumn.create({ data: { boardId: board.id, ...col } });
    }

    return this.findById(board.id, tenantId);
  }

  async update(id: string, dto: Partial<CreateBoardDto>, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.board.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
      },
    });
  }

  async archive(id: string, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.board.update({ where: { id }, data: { isArchived: true } });
  }

  async addColumn(boardId: string, dto: CreateColumnDto, tenantId: string) {
    await this.findById(boardId, tenantId);
    const maxOrder = await this.prisma.boardColumn.aggregate({
      where: { boardId },
      _max: { sortOrder: true },
    });
    return this.prisma.boardColumn.create({
      data: {
        boardId,
        name: dto.name,
        color: dto.color,
        sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
      },
    });
  }

  async updateColumn(_boardId: string, columnId: string, dto: Partial<CreateColumnDto>) {
    return this.prisma.boardColumn.update({
      where: { id: columnId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.color !== undefined && { color: dto.color }),
      },
    });
  }

  async removeColumn(boardId: string, columnId: string, _tenantId: string) {
    const taskCount = await this.prisma.task.count({ where: { columnId, boardId } });
    if (taskCount > 0) throw new BadRequestException(`Column has ${taskCount} tasks. Move them first.`);
    await this.prisma.boardColumn.delete({ where: { id: columnId } });
    return { success: true };
  }

  async reorderColumns(_boardId: string, columnIds: string[]) {
    for (let i = 0; i < columnIds.length; i++) {
      await this.prisma.boardColumn.update({ where: { id: columnIds[i] }, data: { sortOrder: i } });
    }
    return { success: true };
  }
}
