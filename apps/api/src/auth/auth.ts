import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../db/schema.js';

const isProduction = process.env['NODE_ENV'] === 'production';
const databaseUrl = process.env['DATABASE_URL'];
const secret = process.env['BETTER_AUTH_SECRET'];
const baseURL = process.env['BETTER_AUTH_URL'];
const googleClientId = process.env['GOOGLE_CLIENT_ID'];
const googleClientSecret = process.env['GOOGLE_CLIENT_SECRET'];

if (isProduction && !databaseUrl) {
  throw new Error('DATABASE_URL is required in production.');
}

if (isProduction && (!secret || secret.length < 32)) {
  throw new Error(
    'BETTER_AUTH_SECRET must contain at least 32 characters in production.',
  );
}

if (isProduction && (!baseURL || !baseURL.startsWith('https://'))) {
  throw new Error('BETTER_AUTH_URL must be an HTTPS URL in production.');
}

export const trustedOrigins = (
  process.env['WEB_URL'] ?? 'http://localhost:3000,http://localhost:3010'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (
  isProduction &&
  trustedOrigins.some((origin) => !origin.startsWith('https://'))
) {
  throw new Error('WEB_URL must contain only HTTPS origins in production.');
}

const pool = new Pool({
  connectionString:
    databaseUrl ?? 'postgres://postgres:postgres@localhost:5432/tcc',
});

const db = drizzle(pool, { schema });

const socialProviders =
  googleClientId && googleClientSecret
    ? {
        google: {
          clientId: googleClientId,
          clientSecret: googleClientSecret,
        },
      }
    : undefined;

/**
 * Better Auth centralizado. As rotas são expostas via AuthController
 * que encaminha /v1/auth/* para `auth.handler`.
 */
export const auth = betterAuth({
  baseURL: baseURL ?? 'http://localhost:3001',
  basePath: '/v1/auth',
  secret: secret ?? 'dev-only-secret-change-me-32-characters',
  database: drizzleAdapter(db, { provider: 'pg', schema, usePlural: true }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    storage: 'database',
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 60, max: 5 },
    },
  },
  advanced: {
    useSecureCookies: isProduction,
    disableCSRFCheck: false,
    disableOriginCheck: false,
  },
  user: {
    additionalFields: {
      phone: {
        type: 'string',
        required: false,
        input: true,
      },
      role: {
        type: 'string',
        required: true,
        defaultValue: 'CUSTOMER',
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          const phone = typeof user.phone === 'string' ? user.phone : null;
          if (!phone) return;
          await db
            .insert(schema.customerProfiles)
            .values({ userId: user.id, phone })
            .onConflictDoNothing();
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== '/sign-up/email') return;

      const body = ctx.body as Record<string, unknown> | undefined;
      const phone = typeof body?.phone === 'string' ? body.phone : '';
      if (!phone.trim()) {
        if (body) delete body.phone;
        return;
      }
      const normalizedPhone = phone.replace(/\D/g, '');

      if (!/^\d{11}$/.test(normalizedPhone)) {
        throw new APIError('BAD_REQUEST', {
          message: 'A valid phone number is required.',
        });
      }

      if (body) body.phone = normalizedPhone;
    }),
  },
  trustedOrigins,
  ...(socialProviders ? { socialProviders } : {}),
});

export type Auth = typeof auth;
