import { Module } from '@nestjs/common';
import { BasketsController } from './baskets.controller.js';
import { BasketsService } from './baskets.service.js';
import { CartsController } from './carts.controller.js';
import { CartsService } from './carts.service.js';

@Module({
  controllers: [BasketsController, CartsController],
  providers: [BasketsService, CartsService],
  exports: [BasketsService, CartsService],
})
export class BasketsModule {}
