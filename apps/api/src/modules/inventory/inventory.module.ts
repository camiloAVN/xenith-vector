import { Module } from '@nestjs/common';
import { CategoriesController } from './categories/categories.controller';
import { CategoriesService } from './categories/categories.service';
import { LocationsController } from './locations/locations.controller';
import { LocationsService } from './locations/locations.service';
import { ProductsController } from './products/products.controller';
import { ProductsService } from './products/products.service';
import { StockItemsController } from './stock-items/stock-items.controller';
import { StockItemsService } from './stock-items/stock-items.service';
import { MovementsController } from './movements/movements.controller';
import { MovementsService } from './movements/movements.service';

@Module({
  controllers: [
    CategoriesController,
    LocationsController,
    ProductsController,
    StockItemsController,
    MovementsController,
  ],
  providers: [
    CategoriesService,
    LocationsService,
    ProductsService,
    StockItemsService,
    MovementsService,
  ],
})
export class InventoryModule {}
