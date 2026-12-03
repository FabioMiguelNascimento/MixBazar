import { z } from "zod";

export const selectedOptionSchema = z.object({
  variantId: z.string().uuid(),
  optionId: z.string().uuid(),
});

export const cartItemCreateSchema = z
  .object({
    productId: z.string().uuid().optional(),
    basketId: z.string().uuid().optional(),
    quantity: z.number().int().min(1).max(99),
    selectedOptions: z.array(selectedOptionSchema).default([]),
  })
  .refine((value) => Boolean(value.productId) !== Boolean(value.basketId), {
    message: "A cart item must reference either a product or a basket.",
    path: ["productId"],
  });

export const cartItemUpdateSchema = z.object({
  quantity: z.number().int().min(1).max(99),
  selectedOptions: z.array(selectedOptionSchema).optional(),
});

export const mergeVisitorCartSchema = z.object({
  visitorKey: z.string().uuid(),
});

export const basketCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
});

export const basketItemCreateSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(99),
  selectedOptions: z.array(selectedOptionSchema).default([]),
});

export const basketItemUpdateSchema = z.object({
  quantity: z.number().int().min(1).max(99),
  selectedOptions: z.array(selectedOptionSchema).optional(),
});

export type SelectedOptionInput = z.infer<typeof selectedOptionSchema>;
export type CartItemCreateInput = z.infer<typeof cartItemCreateSchema>;
export type CartItemUpdateInput = z.infer<typeof cartItemUpdateSchema>;
export type MergeVisitorCartInput = z.infer<typeof mergeVisitorCartSchema>;
export type BasketCreateInput = z.infer<typeof basketCreateSchema>;
export type BasketItemCreateInput = z.infer<typeof basketItemCreateSchema>;
export type BasketItemUpdateInput = z.infer<typeof basketItemUpdateSchema>;
