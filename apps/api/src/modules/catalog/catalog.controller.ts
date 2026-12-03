import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../auth/roles.decorator.js';
import { AuthGuard } from '../../auth/auth.guard.js';
import { RolesGuard } from '../../auth/roles.guard.js';
import {
  CatalogQueryDto,
  CategoryCreateDto,
  CategoryUpdateDto,
  ProductCreateDto,
  ProductUpdateDto,
} from './dto/catalog.dto.js';
import { CatalogService } from './catalog.service.js';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('categories')
  listCategories() {
    return this.catalog.listCategories();
  }

  @Get('products')
  listProducts(@Query() query: CatalogQueryDto) {
    return this.catalog.listProducts(query);
  }

  @Get('products/:slug')
  getProduct(@Param('slug') slug: string) {
    return this.catalog.getPublicProduct(slug);
  }

  @Get('admin/categories')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('STAFF', 'ADMIN')
  listAdminCategories() {
    return this.catalog.listAdminCategories();
  }

  @Get('admin/products')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('STAFF', 'ADMIN')
  listAdminProducts() {
    return this.catalog.listAdminProducts();
  }

  @Post('admin/categories')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('STAFF', 'ADMIN')
  createCategory(@Body() body: CategoryCreateDto) {
    return this.catalog.createCategory(body);
  }

  @Patch('admin/categories/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('STAFF', 'ADMIN')
  updateCategory(@Param('id') id: string, @Body() body: CategoryUpdateDto) {
    return this.catalog.updateCategory(id, body);
  }

  @Post('admin/products')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('STAFF', 'ADMIN')
  createProduct(@Body() body: ProductCreateDto) {
    return this.catalog.createProduct(body);
  }

  @Patch('admin/products/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('STAFF', 'ADMIN')
  updateProduct(@Param('id') id: string, @Body() body: ProductUpdateDto) {
    return this.catalog.updateProduct(id, body);
  }
}
