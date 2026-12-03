import { AppModuleDefinition } from '../../core';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';

export class InventoryModule implements AppModuleDefinition {
  readonly service = new InventoryService();
  readonly controllers = [new InventoryController(this.service)];
}
