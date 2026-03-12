import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  findAllByTenant(tenantId: string) {
    return this.prisma.role.findMany({
      where: { OR: [{ tenantId }, { tenantId: null }] },
      orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
    });
  }

  async findById(id: string) {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  create(dto: CreateRoleDto, tenantId: string) {
    return this.prisma.role.create({
      data: { ...dto, tenantId, isSystem: false },
    });
  }

  async update(id: string, dto: UpdateRoleDto) {
    await this.findById(id);
    return this.prisma.role.update({ where: { id }, data: dto });
  }

  async delete(id: string) {
    const role = await this.findById(id);
    if (role.isSystem) throw new ForbiddenException('Cannot delete system roles');
    return this.prisma.role.delete({ where: { id } });
  }
}
