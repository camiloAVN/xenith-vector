import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  private slugify(name: string) {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  private buildTree(cats: any[]): any[] {
    const map = new Map<string, any>();
    cats.forEach((c) => map.set(c.id, { ...c, children: [] }));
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
    const cats = await this.prisma.category.findMany({
      where: { tenantId },
      include: { _count: { select: { products: true } } },
      orderBy: { name: 'asc' },
    });
    return this.buildTree(cats);
  }

  async findById(id: string, tenantId: string) {
    const cat = await this.prisma.category.findFirst({
      where: { id, tenantId },
      include: { _count: { select: { products: true } }, children: true },
    });
    if (!cat) throw new NotFoundException('Category not found');
    return cat;
  }

  async create(dto: CreateCategoryDto, tenantId: string) {
    const slug = this.slugify(dto.name);
    const existing = await this.prisma.category.findFirst({ where: { tenantId, slug } });
    if (existing) throw new BadRequestException(`Category slug '${slug}' already exists`);
    return this.prisma.category.create({
      data: { ...dto, slug, tenantId },
    });
  }

  async update(id: string, dto: Partial<CreateCategoryDto>, tenantId: string) {
    await this.findById(id, tenantId);
    const data: any = { ...dto };
    if (dto.name) data.slug = this.slugify(dto.name);
    return this.prisma.category.update({ where: { id }, data });
  }

  async delete(id: string, tenantId: string) {
    await this.findById(id, tenantId);
    const [products, children] = await Promise.all([
      this.prisma.product.count({ where: { categoryId: id, tenantId } }),
      this.prisma.category.count({ where: { parentId: id, tenantId } }),
    ]);
    if (products > 0 || children > 0) {
      throw new BadRequestException('Cannot delete category with products or subcategories');
    }
    return this.prisma.category.delete({ where: { id } });
  }
}
