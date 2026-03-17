import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { TenantStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../database/prisma.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto';

@Injectable()
export class TenantService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.tenant.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findById(id: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  async findBySlug(slug: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { slug } });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  async create(dto: CreateTenantDto) {
    const existing = await this.prisma.tenant.findUnique({ where: { slug: dto.slug } });
    if (existing) throw new ConflictException('Slug already taken');

    const { adminEmail, adminPassword, adminFirstName, adminLastName, ...tenantData } = dto;

    return this.prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({ data: tenantData });

      // Create default tenant roles
      const adminRole = await tx.role.create({
        data: { slug: 'admin', name: 'Admin', permissions: ['tenant.*'], tenantId: tenant.id, isSystem: false },
      });
      await tx.role.create({
        data: { slug: 'vendedor', name: 'Vendedor', permissions: ['crm.*', 'quotes.*'], tenantId: tenant.id, isSystem: false },
      });
      await tx.role.create({
        data: { slug: 'bodeguero', name: 'Bodeguero', permissions: ['inventory.*', 'rfid.*'], tenantId: tenant.id, isSystem: false },
      });

      // Create admin user if credentials were provided — automatically becomes the tenant owner
      if (adminEmail && adminPassword) {
        const passwordHash = await bcrypt.hash(adminPassword, 10);
        await tx.user.create({
          data: {
            email: adminEmail,
            passwordHash,
            firstName: adminFirstName ?? '',
            lastName: adminLastName ?? '',
            tenantId: tenant.id,
            roleId: adminRole.id,
            isActive: true,
            isSuperAdmin: false,
            isOwner: true,
          },
        });
      }

      return tenant;
    });
  }

  async update(id: string, dto: UpdateTenantDto) {
    await this.findById(id);
    return this.prisma.tenant.update({ where: { id }, data: dto });
  }

  async suspend(id: string) {
    await this.findById(id);
    return this.prisma.tenant.update({ where: { id }, data: { status: TenantStatus.SUSPENDED } });
  }

  async reactivate(id: string) {
    await this.findById(id);
    return this.prisma.tenant.update({ where: { id }, data: { status: TenantStatus.ACTIVE } });
  }

  async delete(id: string) {
    await this.findById(id);
    return this.prisma.tenant.delete({ where: { id } });
  }

  async setOwner(tenantId: string, userId: string) {
    // Ensure user belongs to tenant
    const user = await this.prisma.user.findFirst({ where: { id: userId, tenantId } });
    if (!user) throw new NotFoundException('User not found in this tenant');

    // Unset current owner(s), then set the new one
    await this.prisma.$transaction([
      this.prisma.user.updateMany({ where: { tenantId, isOwner: true }, data: { isOwner: false } }),
      this.prisma.user.update({ where: { id: userId }, data: { isOwner: true } }),
    ]);
    return { message: 'Owner updated' };
  }

  async getAdminUser(tenantId: string) {
    return this.prisma.user.findFirst({
      where: { tenantId, role: { slug: 'admin' } },
      select: { id: true, firstName: true, lastName: true, email: true, role: { select: { name: true, slug: true } } },
    });
  }

  async updateAdminUser(tenantId: string, userId: string, dto: UpdateAdminUserDto) {
    const user = await this.prisma.user.findFirst({ where: { id: userId, tenantId } });
    if (!user) throw new NotFoundException('User not found in this tenant');

    if (dto.email) {
      const emailTaken = await this.prisma.user.findFirst({
        where: { email: dto.email, tenantId, id: { not: userId } },
      });
      if (emailTaken) throw new BadRequestException('Email already in use in this tenant');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: { id: true, firstName: true, lastName: true, email: true, role: { select: { name: true, slug: true } } },
    });
  }
}
