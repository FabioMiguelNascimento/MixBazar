import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthGuard, type AuthenticatedRequest } from '../../auth/auth.guard.js';
import { getBasketOwner } from './basket-owner.js';
import {
  CartItemCreateDto,
  CartItemUpdateDto,
  MergeVisitorCartDto,
} from './dto/basket.dto.js';
import { CartsService } from './carts.service.js';

@Controller('carts')
export class CartsController {
  constructor(private readonly carts: CartsService) {}

  @Post('merge')
  @UseGuards(AuthGuard)
  async merge(
    @Req() req: AuthenticatedRequest,
    @Body() body: MergeVisitorCartDto,
  ) {
    return this.carts.mergeVisitorCart(req.auth!.user.id, body.visitorKey);
  }

  @Post()
  async createOrGet(@Req() req: Request) {
    return this.carts.createOrGet(await getBasketOwner(req));
  }

  @Get(':cartId')
  async getById(@Req() req: Request, @Param('cartId') cartId: string) {
    return this.carts.getById(await getBasketOwner(req), cartId);
  }

  @Post(':cartId/items')
  async addItem(
    @Req() req: Request,
    @Param('cartId') cartId: string,
    @Body() body: CartItemCreateDto,
  ) {
    return this.carts.addItem(await getBasketOwner(req), cartId, body);
  }

  @Patch(':cartId/items/:itemId')
  async updateItem(
    @Req() req: Request,
    @Param('cartId') cartId: string,
    @Param('itemId') itemId: string,
    @Body() body: CartItemUpdateDto,
  ) {
    return this.carts.updateItem(
      await getBasketOwner(req),
      cartId,
      itemId,
      body,
    );
  }

  @Delete(':cartId/items/:itemId')
  async removeItem(
    @Req() req: Request,
    @Param('cartId') cartId: string,
    @Param('itemId') itemId: string,
  ) {
    return this.carts.removeItem(await getBasketOwner(req), cartId, itemId);
  }
}
