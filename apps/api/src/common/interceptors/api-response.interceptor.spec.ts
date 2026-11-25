import { Reflector } from '@nestjs/core';
import { firstValueFrom, of } from 'rxjs';
import { ApiResponseInterceptor } from './api-response.interceptor.js';

describe('ApiResponseInterceptor', () => {
  const context = {
    getHandler: () => () => undefined,
    getClass: () => class Controller {},
  } as never;

  it('wraps an unstructured success value', async () => {
    const interceptor = new ApiResponseInterceptor(new Reflector());
    const result = await firstValueFrom(
      interceptor.intercept(context, { handle: () => of({ id: '1' }) }),
    );

    expect(result).toEqual({ success: true, data: { id: '1' } });
  });

  it('does not wrap an already standardized response', async () => {
    const interceptor = new ApiResponseInterceptor(new Reflector());
    const result = await firstValueFrom(
      interceptor.intercept(context, {
        handle: () => of({ success: true, data: { id: '1' } }),
      }),
    );

    expect(result).toEqual({ success: true, data: { id: '1' } });
  });
});
