import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRED_MODULE_KEY } from '../decorators/require-module.decorator';
import { JwtPayload } from '../types/jwt-payload.interface';

@Injectable()
export class ModuleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredModule = this.reflector.getAllAndOverride<string>(REQUIRED_MODULE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredModule) return true;

    const request = context.switchToHttp().getRequest<{ user?: JwtPayload }>();
    const user = request.user;

    if (!user) return false;
    if (user.isSuperAdmin) return true;

    if (!user.modules.includes(requiredModule)) {
      throw new ForbiddenException({
        message: 'Módulo no disponible en tu plan actual',
        module: requiredModule,
      });
    }

    return true;
  }
}
