import { createZodDto } from 'nestjs-zod';
import {
  orderCreateSchema,
  orderListQuerySchema,
  orderStatusUpdateSchema,
} from '@repo/contracts';

export class OrderCreateDto extends createZodDto(orderCreateSchema) {}
export class OrderStatusUpdateDto extends createZodDto(
  orderStatusUpdateSchema,
) {}
export class OrderListQueryDto extends createZodDto(orderListQuerySchema) {}
