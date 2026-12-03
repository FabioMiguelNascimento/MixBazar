import { z } from "zod";

const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, numbers and hyphens.");

const imageInputSchema = z.object({
  url: z.string().url(),
  alt: z.string().trim().max(160).optional(),
  sortOrder: z.number().int().min(0).default(0),
  isPrimary: z.boolean().default(false),
});

const optionInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  priceDelta: z.number().int().default(0),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
});

const variantInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  required: z.boolean().default(false),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
  options: z.array(optionInputSchema).default([]),
});

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  description: z.string().trim().max(500).optional(),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
});

export const categoryUpdateSchema = categoryCreateSchema.partial();

export const productCreateSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().trim().min(2).max(180),
  slug: slugSchema,
  description: z.string().trim().max(2000).optional(),
  price: z.number().int().nonnegative(),
  active: z.boolean().default(true),
  available: z.boolean().default(true),
  images: z.array(imageInputSchema).default([]),
  variants: z.array(variantInputSchema).default([]),
});

export const productUpdateSchema = productCreateSchema.partial();

export const catalogQuerySchema = z.object({
  category: z.string().trim().min(1).max(120).optional(),
  search: z.string().trim().max(120).optional(),
});

export type CategoryCreateInput = z.infer<typeof categoryCreateSchema>;
export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;
export type ProductCreateInput = z.infer<typeof productCreateSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
export type CatalogQueryInput = z.infer<typeof catalogQuerySchema>;
