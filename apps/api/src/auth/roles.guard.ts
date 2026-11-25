import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AUTH_ROLES } from './roles.decorator.js';
import type { AuthenticatedRequest } from './auth.guard.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<string[]>(AUTH_ROLES, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!roles?.length) return true;

    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = req.auth?.user as { role?: unknown } | undefined;
    const role = typeof user?.role === 'string' ? user.role : undefined;

    if (!role || !roles.includes(role)) throw new ForbiddenException();
    return true;
  }
}
