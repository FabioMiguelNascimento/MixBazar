import { SetMetadata } from '@nestjs/common';

export const AUTH_ROLES = Symbol('auth:roles');
export const Roles = (...roles: string[]) => SetMetadata(AUTH_ROLES, roles);
