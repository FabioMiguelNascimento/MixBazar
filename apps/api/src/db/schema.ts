import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  bigint,
  check,
  index,
  jsonb,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

/** Tabelas de domínio (exemplo). */
export const orders = pgTable(
  'orders',
  {
    id: text('id').primaryKey(),
    customerId: text('customer_id')
      .notNull()
      .references(() => users.id),
    status: text('status').notNull().default('REQUESTED'),
    customerName: text('customer_name').notNull(),
    customerEmail: text('customer_email').notNull(),
    customerPhone: text('customer_phone'),
    subtotal: integer('subtotal').notNull().default(0),
    total: integer('total').notNull().default(0),
    discountApplied: boolean('discount_applied').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('orders_customer_id_idx').on(table.customerId),
    index('orders_status_idx').on(table.status),
    check(
      'orders_status_check',
      sql`${table.status} IN ('REQUESTED', 'IN_SERVICE', 'CONFIRMED', 'PREPARING', 'COMPLETED', 'CANCELLED')`,
    ),
  ],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: text('product_id').references(() => products.id, {
      onDelete: 'set null',
    }),
    basketId: text('basket_id').references(() => baskets.id, {
      onDelete: 'set null',
    }),
    itemName: text('item_name').notNull(),
    basketItemsSnapshot: jsonb('basket_items_snapshot'),
    selectedOptions: jsonb('selected_options').notNull().default([]),
    quantity: integer('quantity').notNull(),
    unitPrice: integer('unit_price').notNull(),
    subtotal: integer('subtotal').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('order_items_order_id_idx').on(table.orderId),
    check('order_items_quantity_check', sql`${table.quantity} > 0`),
    check('order_items_unit_price_check', sql`${table.unitPrice} >= 0`),
    check('order_items_subtotal_check', sql`${table.subtotal} >= 0`),
  ],
);

export const orderStatusHistory = pgTable(
  'order_status_history',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    fromStatus: text('from_status'),
    toStatus: text('to_status').notNull(),
    actorId: text('actor_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    note: text('note'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('order_status_history_order_id_idx').on(table.orderId),
    check(
      'order_status_history_to_status_check',
      sql`${table.toStatus} IN ('REQUESTED', 'IN_SERVICE', 'CONFIRMED', 'PREPARING', 'COMPLETED', 'CANCELLED')`,
    ),
    check(
      'order_status_history_from_status_check',
      sql`${table.fromStatus} IS NULL OR ${table.fromStatus} IN ('REQUESTED', 'IN_SERVICE', 'CONFIRMED', 'PREPARING', 'COMPLETED', 'CANCELLED')`,
    ),
  ],
);

export const discounts = pgTable('discounts', {
  code: text('code').primaryKey(),
  active: boolean('active').notNull().default(true),
  expiresAt: timestamp('expires_at'),
});

/**
 * Tabelas mínimas do Better Auth.
 * Em produção prefira `better-auth/db` + drizzle adapter gerando o schema.
 */
export const users = pgTable(
  'users',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull().unique(),
    name: text('name'),
    phone: text('phone'),
    role: text('role').notNull().default('CUSTOMER'),
    emailVerified: boolean('emailVerified').notNull().default(false),
    image: text('image'),
    externalSource: text('external_source'),
    externalId: text('external_id'),
    createdAt: timestamp('createdAt').defaultNow().notNull(),
    updatedAt: timestamp('updatedAt').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('users_external_identity_idx').on(
      table.externalSource,
      table.externalId,
    ),
  ],
);

export const customerProfiles = pgTable('customer_profiles', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  phone: text('phone').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('userId')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
});

export const accounts = pgTable('accounts', {
  id: text('id').primaryKey(),
  userId: text('userId')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  providerId: text('providerId').notNull(),
  accountId: text('accountId').notNull(),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').defaultNow().notNull(),
  updatedAt: timestamp('updatedAt').defaultNow().notNull(),
});

export const verifications = pgTable('verifications', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

/** Estado persistido do rate limit do Better Auth. */
export const rateLimits = pgTable('rate_limit', {
  id: text('id').notNull().unique(),
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  lastRequest: bigint('lastRequest', { mode: 'number' }).notNull(),
});

export const categories = pgTable(
  'categories',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description'),
    active: boolean('active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('categories_active_slug_idx').on(table.slug, table.active),
  ],
);

export const products = pgTable(
  'products',
  {
    id: text('id').primaryKey(),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description'),
    price: integer('price').notNull(),
    active: boolean('active').notNull().default(true),
    available: boolean('available').notNull().default(true),
    externalSource: text('external_source'),
    externalId: text('external_id'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('products_external_identity_idx').on(
      table.externalSource,
      table.externalId,
    ),
  ],
);

export const importRuns = pgTable(
  'import_runs',
  {
    id: text('id').primaryKey(),
    dataType: text('data_type').notNull(),
    fileName: text('file_name').notNull(),
    mimeType: text('mime_type'),
    fileSize: integer('file_size'),
    checksum: text('checksum'),
    actorId: text('actor_id')
      .notNull()
      .references(() => users.id),
    status: text('status').notNull().default('RECEIVED'),
    insertedCount: integer('inserted_count').notNull().default(0),
    updatedCount: integer('updated_count').notNull().default(0),
    ignoredCount: integer('ignored_count').notNull().default(0),
    rejectedCount: integer('rejected_count').notNull().default(0),
    diagnostics: jsonb('diagnostics').notNull().default([]),
    startedAt: timestamp('started_at').defaultNow().notNull(),
    completedAt: timestamp('completed_at'),
  },
  (table) => [
    index('import_runs_data_type_idx').on(table.dataType),
    index('import_runs_status_idx').on(table.status),
    check(
      'import_runs_data_type_check',
      sql`${table.dataType} IN ('PRODUCTS', 'CUSTOMERS')`,
    ),
    check(
      'import_runs_status_check',
      sql`${table.status} IN ('RECEIVED', 'VALIDATING', 'APPLIED', 'REJECTED', 'FAILED')`,
    ),
  ],
);

export const productImages = pgTable('product_images', {
  id: text('id').primaryKey(),
  productId: text('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  alt: text('alt'),
  sortOrder: integer('sort_order').notNull().default(0),
  isPrimary: boolean('is_primary').notNull().default(false),
});

export const productVariants = pgTable('product_variants', {
  id: text('id').primaryKey(),
  productId: text('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  required: boolean('required').notNull().default(false),
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const productOptions = pgTable('product_options', {
  id: text('id').primaryKey(),
  variantId: text('variant_id')
    .notNull()
    .references(() => productVariants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  priceDelta: integer('price_delta').notNull().default(0),
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const carts = pgTable(
  'carts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
    visitorKey: text('visitor_key'),
    status: text('status').notNull().default('ACTIVE'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('carts_user_id_idx').on(table.userId),
    uniqueIndex('carts_visitor_key_idx').on(table.visitorKey),
    check(
      'carts_owner_check',
      sql`${table.userId} IS NOT NULL OR ${table.visitorKey} IS NOT NULL`,
    ),
    check(
      'carts_status_check',
      sql`${table.status} IN ('ACTIVE', 'CONVERTED')`,
    ),
  ],
);

export const baskets = pgTable(
  'baskets',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
    visitorKey: text('visitor_key'),
    name: text('name').notNull(),
    status: text('status').notNull().default('ACTIVE'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('baskets_user_id_idx').on(table.userId),
    uniqueIndex('baskets_visitor_key_idx').on(table.visitorKey),
    check(
      'baskets_owner_check',
      sql`${table.userId} IS NOT NULL OR ${table.visitorKey} IS NOT NULL`,
    ),
    check(
      'baskets_status_check',
      sql`${table.status} IN ('ACTIVE', 'ARCHIVED')`,
    ),
  ],
);

export const cartItems = pgTable(
  'cart_items',
  {
    id: text('id').primaryKey(),
    cartId: text('cart_id')
      .notNull()
      .references(() => carts.id, { onDelete: 'cascade' }),
    productId: text('product_id').references(() => products.id),
    basketId: text('basket_id').references(() => baskets.id),
    quantity: integer('quantity').notNull(),
    selectedOptions: jsonb('selected_options').notNull().default([]),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('cart_items_cart_id_idx').on(table.cartId),
    check('cart_items_quantity_check', sql`${table.quantity} > 0`),
    check(
      'cart_items_target_check',
      sql`(${table.productId} IS NOT NULL AND ${table.basketId} IS NULL) OR (${table.productId} IS NULL AND ${table.basketId} IS NOT NULL)`,
    ),
  ],
);

export const basketItems = pgTable(
  'basket_items',
  {
    id: text('id').primaryKey(),
    basketId: text('basket_id')
      .notNull()
      .references(() => baskets.id, { onDelete: 'cascade' }),
    productId: text('product_id')
      .notNull()
      .references(() => products.id),
    quantity: integer('quantity').notNull(),
    selectedOptions: jsonb('selected_options').notNull().default([]),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('basket_items_basket_id_idx').on(table.basketId),
    check('basket_items_quantity_check', sql`${table.quantity} > 0`),
  ],
);
