import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { CreateLocationDto } from './dto/create-location.dto';

@Injectable()
export class LocationsService {
  constructor(private readonly prisma: PrismaService) {}

  private buildTree(locs: any[]): any[] {
    const map = new Map<string, any>();
    locs.forEach((l) => map.set(l.id, { ...l, children: [] }));
    const roots: any[] = [];
    map.forEach((node) => {
      if (node.parentId && map.has(node.parentId)) {
        map.get(node.parentId).children.push(node);
      } else {
        roots.push(node);
      }
    });
    return roots;
  }

  async findAll(tenantId: string) {
    const locs = await this.prisma.location.findMany({
      where: { tenantId },
      include: { _count: { select: { stockItems: true } } },
      orderBy: { name: 'asc' },
    });
    return this.buildTree(locs);
  }

  async findById(id: string, tenantId: string) {
    const loc = await this.prisma.location.findFirst({
      where: { id, tenantId },
      include: {
        _count: { select: { stockItems: true } },
        stockItems: { include: { product: true }, take: 50 },
      },
    });
    if (!loc) throw new NotFoundException('Location not found');
    return loc;
  }

  async findFlat(tenantId: string) {
    return this.prisma.location.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, type: true, parentId: true },
    });
  }

  async create(dto: CreateLocationDto, tenantId: string) {
    return this.prisma.location.create({ data: { ...dto, tenantId } });
  }

  async update(id: string, dto: Partial<CreateLocationDto>, tenantId: string) {
    await this.findById(id, tenantId);
    return this.prisma.location.update({ where: { id }, data: dto });
  }

  async delete(id: string, tenantId: string) {
    await this.findById(id, tenantId);
    const items = await this.prisma.stockItem.count({ where: { locationId: id, tenantId } });
    if (items > 0) throw new BadRequestException('Cannot delete location with stock items');
    return this.prisma.location.delete({ where: { id } });
  }
}
