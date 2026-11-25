import { All, Controller, Get, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { auth } from './auth.js';
import { AuthGuard, type AuthenticatedRequest } from './auth.guard.js';
import { ApiRawResponse } from '../common/decorators/api-raw-response.decorator.js';
import { Roles } from './roles.decorator.js';
import { RolesGuard } from './roles.guard.js';

export async function handleBetterAuthRequest(req: Request, res: Response) {
  const url = `${req.protocol}://${req.get('host')}${req.originalUrl}`;
  const webReq = new Request(url, {
    method: req.method,
    headers: req.headers as unknown as HeadersInit,
    body:
      req.method === 'GET' || req.method === 'HEAD'
        ? undefined
        : JSON.stringify(req.body ?? {}),
  });
  const webRes = await auth.handler(webReq);
  res.status(webRes.status);
  webRes.headers.forEach((v, k) => res.setHeader(k, v));
  const text = await webRes.text();
  res.send(text);
}

/** Encaminha /v1/auth/* para o handler do Better Auth. */
@Controller('auth')
export class AuthController {
  @Get('me')
  @UseGuards(AuthGuard)
  getCurrentUser(@Req() req: AuthenticatedRequest) {
    return {
      success: true,
      data: req.auth,
    };
  }

  @Get('admin-check')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('STAFF', 'ADMIN')
  getAdminCheck() {
    return { authorized: true };
  }

  @All('/*path')
  @ApiRawResponse()
  async handle(@Req() req: Request, @Res() res: Response) {
    await handleBetterAuthRequest(req, res);
  }
}
