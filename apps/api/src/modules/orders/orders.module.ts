import { Module } from '@nestjs/common';
import { BasketsModule } from '../baskets/baskets.module.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  imports: [BasketsModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
