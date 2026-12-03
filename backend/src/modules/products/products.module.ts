import { AppModuleDefinition } from '../../core';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

export class ProductsModule implements AppModuleDefinition {
  readonly service = new ProductsService();
  readonly controllers = [new ProductsController(this.service)];
}
