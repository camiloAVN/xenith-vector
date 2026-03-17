import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<{
      method: string;
      path: string;
      ip: string;
      user?: { sub?: string; tenantId?: string | null };
    }>();
    const method = req.method;

    // Only log write operations
    if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) {
      return next.handle();
    }

    return next.handle().pipe(
      tap(async () => {
        try {
          if (!req.user?.sub) return;
          const pathParts = req.path.replace('/api/', '').split('/');
          const resource = pathParts[0] ?? 'unknown';
          const resourceId = pathParts[1] && !pathParts[1].includes('?') ? pathParts[1] : undefined;

          await this.prisma.auditLog.create({
            data: {
              tenantId: req.user.tenantId ?? null,
              userId: req.user.sub,
              action: `${method} ${req.path}`,
              resource,
              resourceId,
              metadata: {} as never,
              ipAddress: req.ip,
            },
          });
        } catch (_e) {
          // Don't let audit failures break the request
        }
      }),
    );
  }
}
