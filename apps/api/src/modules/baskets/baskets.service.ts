import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, or } from 'drizzle-orm';
import { createAppError } from '@repo/utils';
import type {
  BasketCreateInput,
  BasketItemCreateInput,
  BasketItemUpdateInput,
  SelectedOptionInput,
} from '@repo/contracts';
import { DRIZZLE, type Db } from '../../db/drizzle.module.js';
import {
  basketItems,
  baskets,
  categories,
  productOptions,
  products,
  productVariants,
} from '../../db/schema.js';
import type { BasketOwner } from './basket-owner.js';

type ProductSelection = {
  product: typeof products.$inferSelect;
  optionPriceDelta: number;
};

@Injectable()
export class BasketsService {
  constructor(@Inject(DRIZZLE) private readonly db: Db) {}

  async create(owner: BasketOwner, input: BasketCreateInput) {
    const [basket] = await this.db
      .insert(baskets)
      .values({
        id: crypto.randomUUID(),
        userId: owner.userId,
        visitorKey: owner.visitorKey,
        name: input.name,
      })
      .returning();

    return this.getById(owner, basket.id);
  }

  async getById(owner: BasketOwner, basketId: string) {
    const basket = await this.findOwnedBasket(owner, basketId);
    const items = await this.db
      .select({ item: basketItems, product: products, category: categories })
      .from(basketItems)
      .innerJoin(products, eq(basketItems.productId, products.id))
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(basketItems.basketId, basket.id))
      .orderBy(asc(basketItems.createdAt));

    const detailedItems = await Promise.all(
      items.map(async ({ item, product, category }) => {
        const selection = await this.resolveSelection(
          product.id,
          item.selectedOptions as SelectedOptionInput[],
        );
        const unitPrice = selection.optionPriceDelta + product.price;
        return {
          ...item,
          selectedOptions: item.selectedOptions,
          product: {
            id: product.id,
            name: product.name,
            slug: product.slug,
            category,
          },
          unitPrice,
          subtotal: unitPrice * item.quantity,
        };
      }),
    );

    return {
      ...basket,
      items: detailedItems,
      subtotal: detailedItems.reduce((total, item) => total + item.subtotal, 0),
    };
  }

  async addItem(
    owner: BasketOwner,
    basketId: string,
    input: BasketItemCreateInput,
  ) {
    const basket = await this.findOwnedBasket(owner, basketId);
    await this.assertProductAvailable(input.productId);
    const selection = await this.resolveSelection(
      input.productId,
      input.selectedOptions,
    );

    const [item] = await this.db
      .insert(basketItems)
      .values({
        id: crypto.randomUUID(),
        basketId: basket.id,
        productId: input.productId,
        quantity: input.quantity,
        selectedOptions: input.selectedOptions,
      })
      .returning();
    await this.touch(basket.id);
    return {
      ...item,
      unitPrice: selection.product.price + selection.optionPriceDelta,
      subtotal:
        (selection.product.price + selection.optionPriceDelta) * input.quantity,
    };
  }

  async updateItem(
    owner: BasketOwner,
    basketId: string,
    itemId: string,
    input: BasketItemUpdateInput,
  ) {
    const basket = await this.findOwnedBasket(owner, basketId);
    const current = await this.db
      .select()
      .from(basketItems)
      .where(
        and(eq(basketItems.id, itemId), eq(basketItems.basketId, basket.id)),
      )
      .limit(1);
    if (!current[0]) throw this.notFound('Basket item not found.');

    const selectedOptions =
      input.selectedOptions ??
      (current[0].selectedOptions as SelectedOptionInput[]);
    const selection = await this.resolveSelection(
      current[0].productId!,
      selectedOptions,
    );
    const [item] = await this.db
      .update(basketItems)
      .set({ quantity: input.quantity, selectedOptions, updatedAt: new Date() })
      .where(eq(basketItems.id, itemId))
      .returning();
    await this.touch(basket.id);
    const unitPrice = selection.product.price + selection.optionPriceDelta;
    return { ...item, unitPrice, subtotal: unitPrice * item.quantity };
  }

  async removeItem(owner: BasketOwner, basketId: string, itemId: string) {
    const basket = await this.findOwnedBasket(owner, basketId);
    const deleted = await this.db
      .delete(basketItems)
      .where(
        and(eq(basketItems.id, itemId), eq(basketItems.basketId, basket.id)),
      )
      .returning({ id: basketItems.id });
    if (!deleted[0]) throw this.notFound('Basket item not found.');
    await this.touch(basket.id);
    return { removed: true, itemId };
  }

  private async findOwnedBasket(owner: BasketOwner, basketId: string) {
    const predicates = [eq(baskets.id, basketId)];
    const ownership = [];
    if (owner.userId) ownership.push(eq(baskets.userId, owner.userId));
    if (owner.visitorKey)
      ownership.push(eq(baskets.visitorKey, owner.visitorKey));
    if (!ownership.length)
      throw createAppError({
        code: 'UNAUTHORIZED',
        message: 'Basket owner is required.',
        status: 401,
      });

    const rows = await this.db
      .select()
      .from(baskets)
      .where(and(...predicates, or(...ownership)))
      .limit(1);
    if (!rows[0]) throw this.notFound('Basket not found.');
    return rows[0];
  }

  private async assertProductAvailable(productId: string) {
    const rows = await this.db
      .select({ id: products.id })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(
        and(
          eq(products.id, productId),
          eq(products.active, true),
          eq(products.available, true),
          eq(categories.active, true),
        ),
      )
      .limit(1);
    if (!rows[0]) throw this.notFound('Product is not available.');
  }

  async resolveSelection(
    productId: string,
    selectedOptions: SelectedOptionInput[],
  ): Promise<ProductSelection> {
    await this.assertProductAvailable(productId);
    const productRows = await this.db
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);
    const product = productRows[0];
    if (!product) throw this.notFound('Product not found.');

    const variants = await this.db
      .select({ variant: productVariants, option: productOptions })
      .from(productVariants)
      .leftJoin(
        productOptions,
        eq(productOptions.variantId, productVariants.id),
      )
      .where(eq(productVariants.productId, productId));
    const activeVariants = variants.filter(({ variant }) => variant.active);
    const selectedVariantIds = new Set<string>();
    const selectedOptionIds = new Set<string>();
    let optionPriceDelta = 0;

    for (const selection of selectedOptions) {
      if (
        selectedVariantIds.has(selection.variantId) ||
        selectedOptionIds.has(selection.optionId)
      ) {
        throw this.invalidSelection();
      }
      const match = activeVariants.find(
        ({ variant, option }) =>
          variant.id === selection.variantId &&
          option?.id === selection.optionId &&
          option.active,
      );
      if (!match?.option) throw this.invalidSelection();
      selectedVariantIds.add(selection.variantId);
      selectedOptionIds.add(selection.optionId);
      optionPriceDelta += match.option.priceDelta;
    }

    for (const { variant } of activeVariants) {
      if (variant.required && !selectedVariantIds.has(variant.id)) {
        throw this.invalidSelection();
      }
    }

    return { product, optionPriceDelta };
  }

  private async touch(basketId: string) {
    await this.db
      .update(baskets)
      .set({ updatedAt: new Date() })
      .where(eq(baskets.id, basketId));
  }

  private invalidSelection() {
    return createAppError({
      code: 'VALIDATION_ERROR',
      message: 'The selected product options are invalid or unavailable.',
      status: 400,
    });
  }

  private notFound(message: string) {
    return createAppError({ code: 'NOT_FOUND', message, status: 404 });
  }
}
