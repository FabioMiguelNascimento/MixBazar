import { createZodDto } from 'nestjs-zod';
import {
  catalogQuerySchema,
  categoryCreateSchema,
  categoryUpdateSchema,
  productCreateSchema,
  productUpdateSchema,
} from '@repo/contracts';

export class CatalogQueryDto extends createZodDto(catalogQuerySchema) {}
export class CategoryCreateDto extends createZodDto(categoryCreateSchema) {}
export class CategoryUpdateDto extends createZodDto(categoryUpdateSchema) {}
export class ProductCreateDto extends createZodDto(productCreateSchema) {}
export class ProductUpdateDto extends createZodDto(productUpdateSchema) {}
