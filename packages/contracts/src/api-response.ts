import { z } from "zod";

export const fieldErrorSchema = z.object({
  key: z.string(),
  message: z.string(),
  regex: z.string().optional(),
  validation: z.string().optional(),
});

export const apiErrorSchema = z.object({
  success: z.literal(false),
  code: z.string(),
  message: z.string(),
  error: z.array(fieldErrorSchema),
});

export type ApiErrorInput = z.infer<typeof apiErrorSchema>;

export function apiSuccessSchema<T extends z.ZodTypeAny>(data: T) {
  return z.object({
    success: z.literal(true),
    data,
  });
}

export const apiSuccessWithoutDataSchema = apiSuccessSchema(z.null());
