import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { JwtPayload } from '../types/jwt-payload.interface';

@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: JwtPayload; tenantId?: string }>();
    const user = request.user;

    if (!user) return true; // public route

    if (!user.isSuperAdmin && user.tenantId) {
      request.tenantId = user.tenantId;
    }

    return true;
  }
}
