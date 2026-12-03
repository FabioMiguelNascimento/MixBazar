import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, ilike, or } from 'drizzle-orm';
import { createAppError } from '@repo/utils';
import type {
  CatalogQueryInput,
  CategoryCreateInput,
  CategoryUpdateInput,
  ProductCreateInput,
  ProductUpdateInput,
} from '@repo/contracts';
import { DRIZZLE, type Db } from '../../db/drizzle.module.js';
import {
  categories,
  productImages,
  productOptions,
  products,
  productVariants,
} from '../../db/schema.js';

@Injectable()
export class CatalogService {
  constructor(@Inject(DRIZZLE) private readonly db: Db) {}

  async listCategories() {
    return this.db
      .select()
      .from(categories)
      .where(eq(categories.active, true))
      .orderBy(asc(categories.sortOrder), asc(categories.name));
  }

  async listAdminCategories() {
    return this.db
      .select()
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.name));
  }

  async listProducts(query: CatalogQueryInput) {
    const conditions = [
      eq(products.active, true),
      eq(products.available, true),
      eq(categories.active, true),
    ];

    if (query.category) {
      conditions.push(eq(categories.slug, query.category));
    }

    if (query.search) {
      const term = `%${query.search}%`;
      conditions.push(
        or(ilike(products.name, term), ilike(products.description, term))!,
      );
    }

    const rows = await this.db
      .select({ product: products, category: categories })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(and(...conditions))
      .orderBy(asc(products.name));

    return Promise.all(
      rows.map(({ product, category }) => this.withDetails(product, category)),
    );
  }

  async listAdminProducts() {
    const rows = await this.db
      .select({ product: products, category: categories })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .orderBy(asc(products.name));

    return Promise.all(
      rows.map(({ product, category }) => this.withDetails(product, category)),
    );
  }

  async getPublicProduct(slug: string) {
    const row = await this.db
      .select({ product: products, category: categories })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(
        and(
          eq(products.slug, slug),
          eq(products.active, true),
          eq(products.available, true),
          eq(categories.active, true),
        ),
      )
      .limit(1);

    if (!row[0])
      throw createAppError({
        code: 'NOT_FOUND',
        message: 'Product not found.',
        status: 404,
      });
    return this.withDetails(row[0].product, row[0].category);
  }

  async createCategory(input: CategoryCreateInput) {
    await this.ensureUniqueSlug(
      categories,
      input.slug,
      'Category slug already exists.',
    );
    const [category] = await this.db
      .insert(categories)
      .values({ id: crypto.randomUUID(), ...input })
      .returning();
    return category;
  }

  async updateCategory(id: string, input: CategoryUpdateInput) {
    const current = await this.db
      .select()
      .from(categories)
      .where(eq(categories.id, id))
      .limit(1);
    if (!current[0])
      throw createAppError({
        code: 'NOT_FOUND',
        message: 'Category not found.',
        status: 404,
      });
    if (input.slug && input.slug !== current[0].slug) {
      await this.ensureUniqueSlug(
        categories,
        input.slug,
        'Category slug already exists.',
        id,
      );
    }
    const [category] = await this.db
      .update(categories)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(categories.id, id))
      .returning();
    return category;
  }

  async createProduct(input: ProductCreateInput) {
    await this.ensureCategory(input.categoryId);
    await this.ensureUniqueSlug(
      products,
      input.slug,
      'Product slug already exists.',
    );
    const { images, variants, ...product } = input;
    const productId = crypto.randomUUID();

    await this.db.transaction(async (tx) => {
      await tx.insert(products).values({ id: productId, ...product });
      await this.replaceDetails(tx, productId, images, variants);
    });

    return this.getAdminProduct(productId);
  }

  async updateProduct(id: string, input: ProductUpdateInput) {
    const current = await this.db
      .select()
      .from(products)
      .where(eq(products.id, id))
      .limit(1);
    if (!current[0])
      throw createAppError({
        code: 'NOT_FOUND',
        message: 'Product not found.',
        status: 404,
      });
    if (input.categoryId) await this.ensureCategory(input.categoryId);
    if (input.slug && input.slug !== current[0].slug) {
      await this.ensureUniqueSlug(
        products,
        input.slug,
        'Product slug already exists.',
        id,
      );
    }

    const { images, variants, ...product } = input;
    await this.db.transaction(async (tx) => {
      if (Object.keys(product).length > 0) {
        await tx
          .update(products)
          .set({ ...product, updatedAt: new Date() })
          .where(eq(products.id, id));
      }
      if (images !== undefined || variants !== undefined) {
        if (images !== undefined) {
          await tx.delete(productImages).where(eq(productImages.productId, id));
          await this.insertImages(tx, id, images);
        }
        if (variants !== undefined) {
          await tx
            .delete(productVariants)
            .where(eq(productVariants.productId, id));
          await this.insertVariants(tx, id, variants);
        }
      }
    });

    return this.getAdminProduct(id);
  }

  private async getAdminProduct(id: string) {
    const row = await this.db
      .select({ product: products, category: categories })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(products.id, id))
      .limit(1);
    if (!row[0])
      throw createAppError({
        code: 'NOT_FOUND',
        message: 'Product not found.',
        status: 404,
      });
    return this.withDetails(row[0].product, row[0].category);
  }

  private async withDetails(
    product: typeof products.$inferSelect,
    category: typeof categories.$inferSelect,
  ) {
    const [images, variants] = await Promise.all([
      this.db
        .select()
        .from(productImages)
        .where(eq(productImages.productId, product.id))
        .orderBy(asc(productImages.sortOrder)),
      this.db
        .select()
        .from(productVariants)
        .where(eq(productVariants.productId, product.id))
        .orderBy(asc(productVariants.sortOrder)),
    ]);

    const options = variants.length
      ? await this.db
          .select()
          .from(productOptions)
          .where(
            or(
              ...variants.map((variant) =>
                eq(productOptions.variantId, variant.id),
              ),
            ),
          )
          .orderBy(asc(productOptions.sortOrder))
      : [];

    return {
      ...product,
      category,
      images,
      variants: variants.map((variant) => ({
        ...variant,
        options: options.filter((option) => option.variantId === variant.id),
      })),
    };
  }

  private async replaceDetails(
    tx: Db,
    productId: string,
    images: ProductCreateInput['images'] = [],
    variants: ProductCreateInput['variants'] = [],
  ) {
    await this.insertImages(tx, productId, images);
    await this.insertVariants(tx, productId, variants);
  }

  private async insertImages(
    tx: Db,
    productId: string,
    images: ProductCreateInput['images'],
  ) {
    if (!images.length) return;
    await tx.insert(productImages).values(
      images.map((image) => ({
        id: crypto.randomUUID(),
        productId,
        ...image,
      })),
    );
  }

  private async insertVariants(
    tx: Db,
    productId: string,
    variants: ProductCreateInput['variants'],
  ) {
    for (const variant of variants) {
      const variantId = crypto.randomUUID();
      await tx.insert(productVariants).values({
        id: variantId,
        productId,
        name: variant.name,
        required: variant.required,
        active: variant.active,
        sortOrder: variant.sortOrder,
      });
      if (variant.options.length) {
        await tx.insert(productOptions).values(
          variant.options.map((option) => ({
            id: crypto.randomUUID(),
            variantId,
            ...option,
          })),
        );
      }
    }
  }

  private async ensureCategory(id: string) {
    const category = await this.db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, id))
      .limit(1);
    if (!category[0])
      throw createAppError({
        code: 'VALIDATION_ERROR',
        message: 'Category not found.',
        status: 400,
      });
  }

  private async ensureUniqueSlug(
    table: typeof categories | typeof products,
    slug: string,
    message: string,
    ignoredId?: string,
  ) {
    const rows = await this.db
      .select({ id: table.id })
      .from(table)
      .where(eq(table.slug, slug))
      .limit(1);
    if (rows[0] && rows[0].id !== ignoredId) {
      throw createAppError({ code: 'CONFLICT', message, status: 409 });
    }
  }
}
