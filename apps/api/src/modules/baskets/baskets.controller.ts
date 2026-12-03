import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { getBasketOwner } from './basket-owner.js';
import {
  BasketCreateDto,
  BasketItemCreateDto,
  BasketItemUpdateDto,
} from './dto/basket.dto.js';
import { BasketsService } from './baskets.service.js';

@Controller('baskets')
export class BasketsController {
  constructor(private readonly baskets: BasketsService) {}

  @Post()
  async create(@Req() req: Request, @Body() body: BasketCreateDto) {
    return this.baskets.create(await getBasketOwner(req), body);
  }

  @Get(':basketId')
  async getById(@Req() req: Request, @Param('basketId') basketId: string) {
    return this.baskets.getById(await getBasketOwner(req), basketId);
  }

  @Post(':basketId/items')
  async addItem(
    @Req() req: Request,
    @Param('basketId') basketId: string,
    @Body() body: BasketItemCreateDto,
  ) {
    return this.baskets.addItem(await getBasketOwner(req), basketId, body);
  }

  @Patch(':basketId/items/:itemId')
  async updateItem(
    @Req() req: Request,
    @Param('basketId') basketId: string,
    @Param('itemId') itemId: string,
    @Body() body: BasketItemUpdateDto,
  ) {
    return this.baskets.updateItem(
      await getBasketOwner(req),
      basketId,
      itemId,
      body,
    );
  }

  @Delete(':basketId/items/:itemId')
  async removeItem(
    @Req() req: Request,
    @Param('basketId') basketId: string,
    @Param('itemId') itemId: string,
  ) {
    return this.baskets.removeItem(await getBasketOwner(req), basketId, itemId);
  }
}
