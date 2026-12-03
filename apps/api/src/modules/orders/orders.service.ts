import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { createAppError } from '@repo/utils';
import type {
  OrderCreateInput,
  OrderListQueryInput,
  OrderStatusUpdateInput,
} from '@repo/contracts';
import { DRIZZLE, type Db } from '../../db/drizzle.module.js';
import {
  carts,
  orderItems,
  orderStatusHistory,
  orders,
} from '../../db/schema.js';
import { BasketsService } from '../baskets/baskets.service.js';
import { CartsService } from '../baskets/carts.service.js';

type CustomerSnapshot = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
};

@Injectable()
export class OrdersService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Db,
    private readonly carts: CartsService,
    private readonly baskets: BasketsService,
  ) {}

  async create(customer: CustomerSnapshot, input: OrderCreateInput) {
    const cart = await this.carts.getById(
      { userId: customer.id, visitorKey: null },
      input.cartId,
    );
    if (cart.status !== 'ACTIVE')
      throw this.invalid('This cart was already submitted.');
    if (!cart.items.length) throw this.invalid('The cart cannot be empty.');

    if (cart.items.some((item) => item.unavailable))
      throw this.invalid('The cart contains an unavailable item.');

    const subtotal = cart.subtotal;
    const orderId = crypto.randomUUID();

    await this.db.transaction(async (tx) => {
      await tx.insert(orders).values({
        id: orderId,
        customerId: customer.id,
        status: 'REQUESTED',
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,
        subtotal,
        total: subtotal,
      });

      for (const item of cart.items) {
        const basketSnapshot = item.basketId
          ? await this.getBasketSnapshot(customer.id, item.basketId)
          : null;
        const itemName =
          'product' in item
            ? item.product?.name
            : 'basket' in item
              ? item.basket?.name
              : undefined;
        await tx.insert(orderItems).values({
          id: crypto.randomUUID(),
          orderId,
          productId: item.productId,
          basketId: item.basketId,
          itemName: itemName ?? 'Item',
          basketItemsSnapshot: basketSnapshot,
          selectedOptions: item.selectedOptions,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.subtotal,
        });
      }

      await tx.insert(orderStatusHistory).values({
        id: crypto.randomUUID(),
        orderId,
        fromStatus: null,
        toStatus: 'REQUESTED',
        actorId: customer.id,
      });

      await tx
        .update(carts)
        .set({ status: 'CONVERTED', updatedAt: new Date() })
        .where(and(eq(carts.id, input.cartId), eq(carts.userId, customer.id)));
    });

    return this.getById(customer.id, orderId);
  }

  async getById(customerId: string, orderId: string) {
    const [order] = await this.db
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.customerId, customerId)))
      .limit(1);
    if (!order) throw this.notFound('Order not found.');

    const items = await this.db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));
    const history = await this.db
      .select()
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, orderId));
    return { ...order, items, history };
  }

  async getWhatsAppHandoff(customerId: string, orderId: string) {
    const order = await this.getById(customerId, orderId);
    const lines = [
      `Olá! Gostaria de falar sobre a solicitação ${order.id}.`,
      '',
      `Cliente: ${order.customerName}`,
      'Itens:',
      ...order.items.map(
        (item) =>
          `- ${item.quantity}x ${item.itemName} — ${this.formatPrice(item.subtotal)}`,
      ),
      '',
      `Total: ${this.formatPrice(order.total)}`,
    ];
    const message = lines.join('\n');
    const configuredNumber = process.env['WHATSAPP_PHONE_NUMBER']?.replace(
      /\D/g,
      '',
    );
    const target = configuredNumber
      ? `https://wa.me/${configuredNumber}`
      : 'https://wa.me/';
    return {
      orderId: order.id,
      message,
      whatsappUrl: `${target}?text=${encodeURIComponent(message)}`,
    };
  }

  async listForCustomer(customerId: string) {
    return this.db
      .select()
      .from(orders)
      .where(eq(orders.customerId, customerId))
      .orderBy(orders.createdAt);
  }

  async listForStaff(query: OrderListQueryInput) {
    const conditions = [];
    if (query.status) conditions.push(eq(orders.status, query.status));
    if (query.customerId)
      conditions.push(eq(orders.customerId, query.customerId));
    return this.db
      .select()
      .from(orders)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(orders.createdAt);
  }

  async getByIdForStaff(orderId: string) {
    const [order] = await this.db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);
    if (!order) throw this.notFound('Order not found.');

    const [items, history] = await Promise.all([
      this.db.select().from(orderItems).where(eq(orderItems.orderId, orderId)),
      this.db
        .select()
        .from(orderStatusHistory)
        .where(eq(orderStatusHistory.orderId, orderId)),
    ]);
    return { ...order, items, history };
  }

  async updateStatus(
    orderId: string,
    actorId: string,
    input: OrderStatusUpdateInput,
  ) {
    const [order] = await this.db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);
    if (!order) throw this.notFound('Order not found.');
    if (!this.isAllowedTransition(order.status, input.status))
      throw this.invalid('This status transition is not allowed.');

    await this.db.transaction(async (tx) => {
      await tx
        .update(orders)
        .set({ status: input.status, updatedAt: new Date() })
        .where(eq(orders.id, orderId));
      await tx.insert(orderStatusHistory).values({
        id: crypto.randomUUID(),
        orderId,
        fromStatus: order.status,
        toStatus: input.status,
        actorId,
        note: input.note,
      });
    });

    return this.getById(order.customerId, orderId);
  }

  private async getBasketSnapshot(customerId: string, basketId: string) {
    const basket = await this.baskets.getById(
      { userId: customerId, visitorKey: null },
      basketId,
    );
    return {
      id: basket.id,
      name: basket.name,
      subtotal: basket.subtotal,
      items: basket.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: item.product?.name ?? 'Item',
        quantity: item.quantity,
        selectedOptions: item.selectedOptions,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
      })),
    };
  }

  private invalid(message: string) {
    return createAppError({ code: 'VALIDATION_ERROR', message, status: 400 });
  }

  private notFound(message: string) {
    return createAppError({ code: 'NOT_FOUND', message, status: 404 });
  }

  private formatPrice(value: number) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value / 100);
  }

  private isAllowedTransition(
    current: string,
    next: OrderStatusUpdateInput['status'],
  ) {
    const transitions: Record<string, string[]> = {
      REQUESTED: ['IN_SERVICE', 'CANCELLED'],
      IN_SERVICE: ['CONFIRMED', 'CANCELLED'],
      CONFIRMED: ['PREPARING', 'CANCELLED'],
      PREPARING: ['COMPLETED', 'CANCELLED'],
      COMPLETED: [],
      CANCELLED: [],
    };
    return transitions[current]?.includes(next) ?? false;
  }
}
