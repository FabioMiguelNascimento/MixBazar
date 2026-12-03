import { createAppError } from '@repo/utils';
import { z } from 'zod';
import type { Request } from 'express';
import { auth } from '../../auth/auth.js';

export interface BasketOwner {
  userId: string | null;
  visitorKey: string | null;
}

function headersFromRequest(req: Request): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(', '));
  }
  return headers;
}

export async function getBasketOwner(req: Request): Promise<BasketOwner> {
  const session = await auth.api.getSession({
    headers: headersFromRequest(req),
  });
  const rawVisitorKey = req.header('x-visitor-key');
  const visitorKey = rawVisitorKey?.trim() || null;

  if (visitorKey && !z.string().uuid().safeParse(visitorKey).success) {
    throw createAppError({
      code: 'VALIDATION_ERROR',
      message: 'The visitor key is invalid.',
      status: 400,
      error: [
        {
          key: 'x-visitor-key',
          message: 'The visitor key must be a valid UUID.',
          validation: 'visitor_key.required.format=uuid',
        },
      ],
    });
  }

  if (!session && !visitorKey) {
    throw createAppError({
      code: 'UNAUTHORIZED',
      message: 'Authentication or a visitor key is required.',
      status: 401,
    });
  }

  return {
    userId: session?.user.id ?? null,
    // Após a autenticação, a conta passa a ser a única proprietária do estado
    // ativo. O merge explícito é o único fluxo que ainda recebe a chave antiga.
    visitorKey: session ? null : visitorKey,
  };
}
