import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../db/schema.js';

const pool = new Pool({
  connectionString:
    process.env['DATABASE_URL'] ??
    'postgres://postgres:postgres@localhost:5432/tcc',
});

const db = drizzle(pool, { schema });

const secret = process.env['BETTER_AUTH_SECRET'];
if (process.env['NODE_ENV'] === 'production' && !secret) {
  throw new Error('BETTER_AUTH_SECRET is required in production.');
}

/**
 * Better Auth centralizado. As rotas são expostas via AuthController
 * que encaminha /v1/auth/* para `auth.handler`.
 */
export const auth = betterAuth({
  baseURL: process.env['BETTER_AUTH_URL'] ?? 'http://localhost:3001',
  basePath: '/v1/auth',
  secret: secret ?? 'dev-only-secret-change-me-32-characters',
  database: drizzleAdapter(db, { provider: 'pg', schema, usePlural: true }),
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      phone: {
        type: 'string',
        required: true,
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
  trustedOrigins: [
    process.env['WEB_URL'] ?? 'http://localhost:3000',
    ...(process.env['NODE_ENV'] === 'production'
      ? []
      : ['http://localhost:3000', 'http://localhost:3010']),
  ],
});

export type Auth = typeof auth;
