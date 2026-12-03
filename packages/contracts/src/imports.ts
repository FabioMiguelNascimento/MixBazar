import { z } from "zod";

export const importDataTypeSchema = z.enum(["PRODUCTS", "CUSTOMERS"]);
export const importStatusSchema = z.enum([
  "RECEIVED",
  "VALIDATING",
  "APPLIED",
  "REJECTED",
  "FAILED",
]);

export const importRunCreateSchema = z.object({
  dataType: importDataTypeSchema,
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().max(120).optional(),
  fileSize: z.number().int().nonnegative().optional(),
  checksum: z.string().trim().max(128).optional(),
});

export const importRequestSchema = z.object({
  dataType: importDataTypeSchema,
});

export type ImportDataType = z.infer<typeof importDataTypeSchema>;
export type ImportStatus = z.infer<typeof importStatusSchema>;
export type ImportRunCreateInput = z.infer<typeof importRunCreateSchema>;
export type ImportRequestInput = z.infer<typeof importRequestSchema>;
