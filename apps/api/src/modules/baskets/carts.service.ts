import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, or } from 'drizzle-orm';
import { createAppError } from '@repo/utils';
import type { CartItemCreateInput, CartItemUpdateInput } from '@repo/contracts';
import { DRIZZLE, type Db } from '../../db/drizzle.module.js';
import {
  baskets,
  cartItems,
  carts,
  categories,
  products,
} from '../../db/schema.js';
import type { BasketOwner } from './basket-owner.js';
import { BasketsService } from './baskets.service.js';

@Injectable()
export class CartsService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Db,
    private readonly baskets: BasketsService,
  ) {}

  async createOrGet(owner: BasketOwner) {
    const existing = await this.findOwnedCart(owner);
    if (existing) return this.getById(owner, existing.id);

    const [cart] = await this.db
      .insert(carts)
      .values({
        id: crypto.randomUUID(),
        userId: owner.userId,
        visitorKey: owner.visitorKey,
      })
      .returning();
    return this.getById(owner, cart.id);
  }

  async getById(owner: BasketOwner, cartId: string) {
    const cart = await this.findOwnedCart(owner, cartId);
    const rows = await this.db
      .select({ item: cartItems, product: products, category: categories })
      .from(cartItems)
      .leftJoin(products, eq(cartItems.productId, products.id))
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(cartItems.cartId, cart.id))
      .orderBy(asc(cartItems.createdAt));

    const items = await Promise.all(
      rows.map(async ({ item, product, category }) => {
        if (item.basketId) {
          let basket;
          try {
            basket = await this.baskets.getById(owner, item.basketId);
          } catch {
            return {
              ...item,
              unavailable: true,
              unitPrice: 0,
              subtotal: 0,
              basket: null,
            };
          }
          const unitPrice = basket.subtotal;
          return {
            ...item,
            unavailable: false,
            basket: {
              id: basket.id,
              name: basket.name,
              subtotal: basket.subtotal,
            },
            unitPrice,
            subtotal: unitPrice * item.quantity,
          };
        }

        if (!product || !category) {
          return {
            ...item,
            unavailable: true,
            unitPrice: 0,
            subtotal: 0,
            product: null,
          };
        }
        let selection;
        try {
          selection = await this.baskets.resolveSelection(
            product.id,
            item.selectedOptions as Array<{
              variantId: string;
              optionId: string;
            }>,
          );
        } catch {
          return {
            ...item,
            unavailable: true,
            unitPrice: 0,
            subtotal: 0,
            product: {
              id: product.id,
              name: product.name,
              slug: product.slug,
              category,
            },
          };
        }
        const unitPrice = selection.product.price + selection.optionPriceDelta;
        return {
          ...item,
          unavailable: false,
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
      ...cart,
      items,
      subtotal: items.reduce((total, item) => total + item.subtotal, 0),
    };
  }

  async addItem(
    owner: BasketOwner,
    cartId: string,
    input: CartItemCreateInput,
  ) {
    const cart = await this.findOwnedCart(owner, cartId);
    let unitPrice: number;

    if (input.basketId) {
      if (input.selectedOptions.length) throw this.invalidItem();
      const basket = await this.baskets.getById(owner, input.basketId);
      unitPrice = basket.subtotal;
    } else {
      const selection = await this.baskets.resolveSelection(
        input.productId!,
        input.selectedOptions,
      );
      unitPrice = selection.product.price + selection.optionPriceDelta;
    }

    const [item] = await this.db
      .insert(cartItems)
      .values({
        id: crypto.randomUUID(),
        cartId: cart.id,
        productId: input.productId ?? null,
        basketId: input.basketId ?? null,
        quantity: input.quantity,
        selectedOptions: input.selectedOptions,
      })
      .returning();
    await this.touch(cart.id);
    return { ...item, unitPrice, subtotal: unitPrice * item.quantity };
  }

  async updateItem(
    owner: BasketOwner,
    cartId: string,
    itemId: string,
    input: CartItemUpdateInput,
  ) {
    const cart = await this.findOwnedCart(owner, cartId);
    const current = await this.db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)))
      .limit(1);
    if (!current[0]) throw this.notFound('Cart item not found.');
    if (current[0].basketId && input.selectedOptions?.length)
      throw this.invalidItem();

    const selectedOptions =
      input.selectedOptions ??
      (current[0].selectedOptions as Array<{
        variantId: string;
        optionId: string;
      }>);
    let unitPrice: number;
    if (current[0].basketId) {
      const basket = await this.baskets.getById(owner, current[0].basketId);
      unitPrice = basket.subtotal;
    } else {
      const selection = await this.baskets.resolveSelection(
        current[0].productId!,
        selectedOptions,
      );
      unitPrice = selection.product.price + selection.optionPriceDelta;
    }

    const [item] = await this.db
      .update(cartItems)
      .set({ quantity: input.quantity, selectedOptions, updatedAt: new Date() })
      .where(eq(cartItems.id, itemId))
      .returning();
    await this.touch(cart.id);
    return { ...item, unitPrice, subtotal: unitPrice * item.quantity };
  }

  async removeItem(owner: BasketOwner, cartId: string, itemId: string) {
    const cart = await this.findOwnedCart(owner, cartId);
    const deleted = await this.db
      .delete(cartItems)
      .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)))
      .returning({ id: cartItems.id });
    if (!deleted[0]) throw this.notFound('Cart item not found.');
    await this.touch(cart.id);
    return { removed: true, itemId };
  }

  async mergeVisitorCart(userId: string, visitorKey: string) {
    const result = await this.db.transaction(async (tx) => {
      let [targetCart] = await tx
        .select()
        .from(carts)
        .where(and(eq(carts.userId, userId), eq(carts.status, 'ACTIVE')))
        .limit(1);

      if (!targetCart) {
        [targetCart] = await tx
          .insert(carts)
          .values({ id: crypto.randomUUID(), userId, visitorKey: null })
          .returning();
      }

      await tx
        .update(baskets)
        .set({ userId, visitorKey: null, updatedAt: new Date() })
        .where(eq(baskets.visitorKey, visitorKey));

      const visitorCarts = await tx
        .select()
        .from(carts)
        .where(
          and(eq(carts.visitorKey, visitorKey), eq(carts.status, 'ACTIVE')),
        );

      let mergedItems = 0;
      for (const visitorCart of visitorCarts) {
        const visitorItems = await tx
          .select()
          .from(cartItems)
          .where(eq(cartItems.cartId, visitorCart.id));
        const targetItems = await tx
          .select()
          .from(cartItems)
          .where(eq(cartItems.cartId, targetCart.id));

        for (const visitorItem of visitorItems) {
          const duplicate = targetItems.find(
            (targetItem) =>
              targetItem.productId === visitorItem.productId &&
              targetItem.basketId === visitorItem.basketId &&
              this.sameOptions(
                targetItem.selectedOptions,
                visitorItem.selectedOptions,
              ),
          );

          if (duplicate) {
            await tx
              .update(cartItems)
              .set({
                quantity: duplicate.quantity + visitorItem.quantity,
                updatedAt: new Date(),
              })
              .where(eq(cartItems.id, duplicate.id));
            await tx.delete(cartItems).where(eq(cartItems.id, visitorItem.id));
            duplicate.quantity += visitorItem.quantity;
          } else {
            await tx
              .update(cartItems)
              .set({ cartId: targetCart.id, updatedAt: new Date() })
              .where(eq(cartItems.id, visitorItem.id));
            targetItems.push({ ...visitorItem, cartId: targetCart.id });
          }
          mergedItems += 1;
        }

        await tx.delete(carts).where(eq(carts.id, visitorCart.id));
      }

      return { cartId: targetCart.id, mergedItems };
    });

    return {
      merged: result.mergedItems > 0,
      mergedItems: result.mergedItems,
      cart: await this.getById({ userId, visitorKey: null }, result.cartId),
    };
  }

  private async findOwnedCart(owner: BasketOwner, cartId?: string) {
    const ownership = [];
    if (owner.userId) ownership.push(eq(carts.userId, owner.userId));
    if (owner.visitorKey)
      ownership.push(eq(carts.visitorKey, owner.visitorKey));
    if (!ownership.length)
      throw createAppError({
        code: 'UNAUTHORIZED',
        message: 'Cart owner is required.',
        status: 401,
      });

    const conditions = [eq(carts.status, 'ACTIVE'), or(...ownership)];
    if (cartId) conditions.push(eq(carts.id, cartId));
    const rows = await this.db
      .select()
      .from(carts)
      .where(and(...conditions))
      .limit(1);
    if (cartId && !rows[0]) throw this.notFound('Cart not found.');
    return rows[0] ?? null;
  }

  private async touch(cartId: string) {
    await this.db
      .update(carts)
      .set({ updatedAt: new Date() })
      .where(eq(carts.id, cartId));
  }

  private sameOptions(left: unknown, right: unknown) {
    const normalize = (value: unknown) =>
      Array.isArray(value)
        ? value.map((item) => JSON.stringify(item)).sort()
        : [];
    return JSON.stringify(normalize(left)) === JSON.stringify(normalize(right));
  }

  private invalidItem() {
    return createAppError({
      code: 'VALIDATION_ERROR',
      message: 'The cart item is invalid.',
      status: 400,
    });
  }

  private notFound(message: string) {
    return createAppError({ code: 'NOT_FOUND', message, status: 404 });
  }
}
