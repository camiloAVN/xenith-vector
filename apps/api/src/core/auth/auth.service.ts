import {
  ConflictException,
  ForbiddenException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../database/prisma.service';
import { JwtPayload } from '../../common/types/jwt-payload.interface';
import { LoginDto } from './dto/login.dto';
import { SignupDto } from './dto/signup.dto';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

@Injectable()
export class AuthService implements OnModuleInit {
  // Pre-generated at startup for timing normalization (prevents user enumeration
  // via response time differences when the user email doesn't exist).
  private dummyHash!: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async onModuleInit() {
    this.dummyHash = await bcrypt.hash('__dummy_timing_normalization__', 10);
  }

  async login(dto: LoginDto, _ip?: string) {
    let tenantId: string | null = null;

    if (dto.tenantSlug) {
      const tenant = await this.prisma.tenant.findUnique({
        where: { slug: dto.tenantSlug },
      });
      if (!tenant) {
        // Run dummy compare to normalize timing and prevent tenant enumeration
        await bcrypt.compare(dto.password, this.dummyHash);
        throw new UnauthorizedException('Credenciales incorrectas');
      }
      tenantId = tenant.id;
    }

    const user = await this.prisma.user.findFirst({
      where: { email: dto.email, tenantId, isActive: true },
      include: { role: true },
    });

    // Always run bcrypt regardless of whether the user exists.
    // This normalizes response time and prevents email enumeration via timing.
    const isValid = await bcrypt.compare(
      dto.password,
      user?.passwordHash ?? this.dummyHash,
    );

    // Check lockout AFTER bcrypt to keep timing consistent
    if (user && user.lockedUntil && user.lockedUntil > new Date()) {
      const minutesLeft = Math.ceil(
        (user.lockedUntil.getTime() - Date.now()) / 60000,
      );
      throw new ForbiddenException(
        `Cuenta bloqueada temporalmente. Intenta de nuevo en ${minutesLeft} minuto(s).`,
      );
    }

    if (!user || !isValid) {
      // Increment failed attempts only when the user exists (not for phantom emails)
      if (user) {
        const newAttempts = user.failedLoginAttempts + 1;
        await this.prisma.user.update({
          where: { id: user.id },
          data: {
            failedLoginAttempts: newAttempts,
            ...(newAttempts >= MAX_FAILED_ATTEMPTS && {
              lockedUntil: new Date(Date.now() + LOCKOUT_DURATION_MS),
            }),
          },
        });
      }
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    const [modules, tenant] = await Promise.all([
      tenantId
        ? this.prisma.tenantModule
            .findMany({ where: { tenantId, isActive: true } })
            .then((ms) => ms.map((m) => m.moduleSlug))
        : Promise.resolve([]),
      tenantId
        ? this.prisma.tenant.findUnique({ where: { id: tenantId }, select: { hasPaid: true } })
        : Promise.resolve(null),
    ]);

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      role: user.role.slug,
      isSuperAdmin: user.isSuperAdmin,
      isOwner: user.isOwner,
      hasPaid: user.isSuperAdmin ? true : (tenant?.hasPaid ?? false),
      modules,
      modulePermissions: (user.modulePermissions as Record<string, { view: boolean; edit: boolean }>) ?? {},
    };

    const accessToken = this.jwtService.sign(payload);
    const refreshToken = await this.generateRefreshToken(user.id);

    // Reset lockout counters and update last login on success
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        isSuperAdmin: user.isSuperAdmin,
        role: user.role.slug,
        theme: user.theme,
      },
    };
  }

  async refreshToken(token: string) {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token },
      include: { user: { include: { role: true } } },
    });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const { user } = stored;
    const [modules, tenant] = await Promise.all([
      user.tenantId
        ? this.prisma.tenantModule
            .findMany({ where: { tenantId: user.tenantId, isActive: true } })
            .then((ms) => ms.map((m) => m.moduleSlug))
        : Promise.resolve([]),
      user.tenantId
        ? this.prisma.tenant.findUnique({ where: { id: user.tenantId }, select: { hasPaid: true } })
        : Promise.resolve(null),
    ]);

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      role: user.role.slug,
      isSuperAdmin: user.isSuperAdmin,
      isOwner: user.isOwner,
      hasPaid: user.isSuperAdmin ? true : (tenant?.hasPaid ?? false),
      modules,
      modulePermissions: (user.modulePermissions as Record<string, { view: boolean; edit: boolean }>) ?? {},
    };

    return {
      accessToken: this.jwtService.sign(payload),
      refreshToken: await this.generateRefreshToken(user.id),
    };
  }

  async signup(dto: SignupDto) {
    const slugExists = await this.prisma.tenant.findUnique({ where: { slug: dto.slug } });
    if (slugExists) throw new ConflictException('El identificador de empresa ya está en uso');

    const emailExists = await this.prisma.user.findFirst({ where: { email: dto.email } });
    if (emailExists) throw new ConflictException('El correo electrónico ya está registrado');

    const { tenant, user } = await this.prisma.$transaction(async (tx) => {
      const newTenant = await tx.tenant.create({
        data: {
          name: dto.companyName,
          slug: dto.slug,
          plan: dto.plan,
          status: 'TRIAL',
          hasPaid: false,
        },
      });

      const adminRole = await tx.role.create({
        data: { slug: 'admin', name: 'Admin', permissions: ['tenant.*'], tenantId: newTenant.id, isSystem: false },
      });
      await tx.role.create({
        data: { slug: 'vendedor', name: 'Vendedor', permissions: ['crm.*', 'quotes.*'], tenantId: newTenant.id, isSystem: false },
      });
      await tx.role.create({
        data: { slug: 'bodeguero', name: 'Bodeguero', permissions: ['inventory.*', 'rfid.*'], tenantId: newTenant.id, isSystem: false },
      });

      const passwordHash = await bcrypt.hash(dto.password, 10);
      const newUser = await tx.user.create({
        data: {
          email: dto.email,
          passwordHash,
          firstName: dto.firstName,
          lastName: dto.lastName,
          tenantId: newTenant.id,
          roleId: adminRole.id,
          isActive: true,
          isSuperAdmin: false,
          isOwner: true,
        },
        include: { role: true },
      });

      return { tenant: newTenant, user: newUser };
    });

    const jwtPayload: JwtPayload = {
      sub: user.id,
      email: user.email,
      tenantId: tenant.id,
      role: user.role.slug,
      isSuperAdmin: false,
      isOwner: true,
      hasPaid: false,
      modules: [],
      modulePermissions: {},
    };

    const accessToken = this.jwtService.sign(jwtPayload);
    const refreshToken = await this.generateRefreshToken(user.id);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        isSuperAdmin: false,
        role: 'admin',
        theme: 'cyber-blue',
        hasPaid: false,
        tenantSlug: tenant.slug,
      },
    };
  }

  async logout(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { message: 'Logged out successfully' };
  }

  private async generateRefreshToken(userId: string): Promise<string> {
    const token = crypto.randomUUID();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await this.prisma.refreshToken.create({ data: { userId, token, expiresAt } });
    return token;
  }
}
