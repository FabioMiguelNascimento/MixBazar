import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, type AuthenticatedRequest } from '../../auth/auth.guard.js';
import { Roles } from '../../auth/roles.decorator.js';
import { RolesGuard } from '../../auth/roles.guard.js';
import {
  OrderCreateDto,
  OrderListQueryDto,
  OrderStatusUpdateDto,
} from './dto/order.dto.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
@UseGuards(AuthGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() body: OrderCreateDto) {
    const user = req.auth!.user;
    return this.orders.create(
      {
        id: user.id,
        name: user.name ?? '',
        email: user.email,
        phone: user.phone ?? null,
      },
      body,
    );
  }

  @Get('mine')
  listMine(@Req() req: AuthenticatedRequest) {
    return this.orders.listForCustomer(req.auth!.user.id);
  }

  @Get('admin')
  @UseGuards(RolesGuard)
  @Roles('STAFF', 'ADMIN')
  listForStaff(@Query() query: OrderListQueryDto) {
    return this.orders.listForStaff(query);
  }

  @Get('admin/:orderId')
  @UseGuards(RolesGuard)
  @Roles('STAFF', 'ADMIN')
  getForStaff(@Param('orderId') orderId: string) {
    return this.orders.getByIdForStaff(orderId);
  }

  @Get(':orderId')
  getById(@Req() req: AuthenticatedRequest, @Param('orderId') orderId: string) {
    return this.orders.getById(req.auth!.user.id, orderId);
  }

  @Get(':orderId/whatsapp')
  handoff(@Req() req: AuthenticatedRequest, @Param('orderId') orderId: string) {
    return this.orders.getWhatsAppHandoff(req.auth!.user.id, orderId);
  }

  @Patch(':orderId/status')
  @UseGuards(RolesGuard)
  @Roles('STAFF', 'ADMIN')
  updateStatus(
    @Req() req: AuthenticatedRequest,
    @Param('orderId') orderId: string,
    @Body() body: OrderStatusUpdateDto,
  ) {
    return this.orders.updateStatus(orderId, req.auth!.user.id, body);
  }
}
