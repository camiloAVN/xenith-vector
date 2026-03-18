import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../database/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

const USER_SELECT = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  avatarUrl: true,
  position: true,
  theme: true,
  modulePermissions: true,
  isActive: true,
  isSuperAdmin: true,
  isOwner: true,
  lastLoginAt: true,
  createdAt: true,
  role: { select: { id: true, name: true, slug: true } },
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAllByTenant(tenantId: string) {
    return this.prisma.user.findMany({ where: { tenantId }, select: USER_SELECT });
  }

  async findById(id: string, tenantId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, tenantId },
      select: USER_SELECT,
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async create(dto: CreateUserDto, tenantId: string) {
    const exists = await this.prisma.user.findFirst({
      where: { email: dto.email, tenantId },
    });
    if (exists) throw new ConflictException('Email already exists in this tenant');

    const { password, modulePermissions, ...rest } = dto;
    const passwordHash = await bcrypt.hash(password, 10);

    return this.prisma.user.create({
      data: {
        ...rest,
        firstName: rest.firstName ?? '',
        lastName: rest.lastName ?? '',
        passwordHash,
        tenantId,
        modulePermissions: (modulePermissions as object) ?? {},
      },
      select: USER_SELECT,
    });
  }

  async update(id: string, dto: UpdateUserDto, tenantId: string, callerId: string, callerIsSuperAdmin: boolean) {
    const target = await this.findById(id, tenantId);
    if (target.isOwner && !callerIsSuperAdmin && target.id !== callerId) {
      throw new ForbiddenException('No puedes editar al administrador general del tenant');
    }
    const { password, modulePermissions, ...rest } = dto;
    const data: Record<string, unknown> = { ...rest };
    if (password) data.passwordHash = await bcrypt.hash(password, 10);
    if (modulePermissions !== undefined) data.modulePermissions = modulePermissions as object;
    return this.prisma.user.update({ where: { id }, data, select: USER_SELECT });
  }

  async deactivate(id: string, tenantId: string, callerId: string, callerIsSuperAdmin: boolean) {
    const target = await this.findById(id, tenantId);
    if (target.isOwner && !callerIsSuperAdmin) {
      throw new ForbiddenException('No puedes desactivar al administrador general del tenant');
    }
    if (target.id === callerId) {
      throw new ForbiddenException('No puedes desactivarte a ti mismo');
    }
    return this.prisma.user.update({
      where: { id },
      data: { isActive: false },
      select: USER_SELECT,
    });
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        avatarUrl: true,
        theme: true,
        role: { select: { name: true, slug: true } },
        tenant: { select: { plan: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateTheme(userId: string, theme: string) {
    const valid = ['cyber-blue', 'obsidian', 'arctic', 'cloud'];
    if (!valid.includes(theme)) {
      throw new Error('Invalid theme');
    }
    await this.prisma.user.update({ where: { id: userId }, data: { theme } });
    return { theme };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const isValid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!isValid) throw new UnauthorizedException('Contraseña actual incorrecta');

    const newHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });
    return { message: 'Contraseña actualizada correctamente' };
  }
}
