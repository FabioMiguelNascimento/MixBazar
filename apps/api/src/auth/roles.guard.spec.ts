import { ForbiddenException } from '@nestjs/common';
import { RolesGuard } from './roles.guard.js';

function contextWithRole(role: string | undefined) {
  return {
    getHandler: () => () => undefined,
    getClass: () => class Controller {},
    switchToHttp: () => ({
      getRequest: () => ({ auth: role ? { user: { role } } : undefined }),
    }),
  } as never;
}

describe('RolesGuard', () => {
  it('allows routes without role metadata', () => {
    const reflector = { getAllAndOverride: () => undefined };
    const guard = new RolesGuard(reflector as never);

    expect(guard.canActivate(contextWithRole('CUSTOMER'))).toBe(true);
  });

  it('allows a role listed by the route', () => {
    const reflector = { getAllAndOverride: () => ['STAFF', 'ADMIN'] };
    const guard = new RolesGuard(reflector as never);

    expect(guard.canActivate(contextWithRole('STAFF'))).toBe(true);
    expect(guard.canActivate(contextWithRole('ADMIN'))).toBe(true);
  });

  it('rejects a customer from staff routes', () => {
    const reflector = { getAllAndOverride: () => ['STAFF', 'ADMIN'] };
    const guard = new RolesGuard(reflector as never);

    expect(() => guard.canActivate(contextWithRole('CUSTOMER'))).toThrow(
      ForbiddenException,
    );
  });
});
