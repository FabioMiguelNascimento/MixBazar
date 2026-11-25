import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { map, type Observable } from 'rxjs';
import { isApiResponse, type ApiSuccessPayload } from '@repo/types';
import { API_RAW_RESPONSE } from '../decorators/api-raw-response.decorator.js';

@Injectable()
export class ApiResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiSuccessPayload<unknown> | unknown> {
    const raw = this.reflector.getAllAndOverride<boolean>(API_RAW_RESPONSE, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (raw) return next.handle();

    return next.handle().pipe(
      map((data: unknown) =>
        isApiResponse(data)
          ? data
          : {
              success: true as const,
              data: data === undefined ? null : data,
            },
      ),
    );
  }
}
