import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DrizzleModule } from './db/drizzle.module.js';
import { AuthController } from './auth/auth.controller.js';
import { DiscountsController } from './modules/discounts/discounts.controller.js';
import { DiscountsService } from './modules/discounts/discounts.service.js';
import { AuthGuard } from './auth/auth.guard.js';
import { RolesGuard } from './auth/roles.guard.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { BasketsModule } from './modules/baskets/baskets.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { ImportsModule } from './modules/imports/imports.module.js';

@Module({
  imports: [
    DrizzleModule,
    CatalogModule,
    BasketsModule,
    OrdersModule,
    ImportsModule,
  ],
  controllers: [AppController, AuthController, DiscountsController],
  providers: [AppService, DiscountsService, AuthGuard, RolesGuard],
})
export class AppModule {}
