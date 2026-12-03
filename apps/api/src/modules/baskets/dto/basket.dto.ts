import { createZodDto } from 'nestjs-zod';
import {
  basketCreateSchema,
  basketItemCreateSchema,
  basketItemUpdateSchema,
  cartItemCreateSchema,
  cartItemUpdateSchema,
  mergeVisitorCartSchema,
} from '@repo/contracts';

export class BasketCreateDto extends createZodDto(basketCreateSchema) {}
export class BasketItemCreateDto extends createZodDto(basketItemCreateSchema) {}
export class BasketItemUpdateDto extends createZodDto(basketItemUpdateSchema) {}
export class CartItemCreateDto extends createZodDto(cartItemCreateSchema) {}
export class CartItemUpdateDto extends createZodDto(cartItemUpdateSchema) {}
export class MergeVisitorCartDto extends createZodDto(mergeVisitorCartSchema) {}
