import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { ZodValidationPipe } from 'nestjs-zod';
import { AppModule } from './app.module.js';
import { AppErrorFilter } from './common/filters/app-error.filter.js';
import { ApiResponseInterceptor } from './common/interceptors/api-response.interceptor.js';
import { Reflector } from '@nestjs/core';
import type { NextFunction, Request, Response } from 'express';
import { handleBetterAuthRequest } from './auth/auth.controller.js';
import { trustedOrigins } from './auth/auth.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    cors: {
      origin: trustedOrigins,
      credentials: true,
    },
  });
  app.setGlobalPrefix('v1');
  app.use(helmet());
  app.use('/v1/auth', (req: Request, res: Response, next: NextFunction) => {
    if (
      req.path === '/me' ||
      req.path === '/admin-check' ||
      req.method === 'GET' ||
      req.method === 'HEAD'
    ) {
      next();
      return;
    }
    let rawBody = '';
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => {
      rawBody += chunk;
    });
    req.on('end', () => {
      try {
        req.body = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        req.body = {};
      }
      void handleBetterAuthRequest(req, res).catch(next);
    });
  });
  // Pipe global do nestjs-zod: valida todo DTO criado via createZodDto()
  // e lança ZodValidationException, que o AppErrorFilter converte
  // para o formato { success: false, code, message, error[] }.
  app.useGlobalPipes(new ZodValidationPipe());
  app.useGlobalFilters(new AppErrorFilter());
  app.useGlobalInterceptors(new ApiResponseInterceptor(app.get(Reflector)));
  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
