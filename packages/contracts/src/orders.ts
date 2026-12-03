import { z } from "zod";

export const orderStatusSchema = z.enum([
  "REQUESTED",
  "IN_SERVICE",
  "CONFIRMED",
  "PREPARING",
  "COMPLETED",
  "CANCELLED",
]);

export const selectedOrderOptionSchema = z.object({
  variantId: z.string().uuid(),
  optionId: z.string().uuid(),
});

export const orderCreateSchema = z.object({
  cartId: z.string().uuid(),
});

export const orderStatusUpdateSchema = z.object({
  status: orderStatusSchema,
  note: z.string().trim().max(500).optional(),
});

export const orderListQuerySchema = z.object({
  status: orderStatusSchema.optional(),
  customerId: z.string().min(1).optional(),
});

export type OrderStatusInput = z.infer<typeof orderStatusSchema>;
export type SelectedOrderOptionInput = z.infer<typeof selectedOrderOptionSchema>;
export type OrderCreateInput = z.infer<typeof orderCreateSchema>;
export type OrderStatusUpdateInput = z.infer<typeof orderStatusUpdateSchema>;
export type OrderListQueryInput = z.infer<typeof orderListQuerySchema>;
