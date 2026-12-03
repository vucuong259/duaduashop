import { AppModuleDefinition } from '../../core';
import { CouponsController } from './coupons.controller';
import { CouponsService } from './coupons.service';

export class CouponsModule implements AppModuleDefinition {
  readonly service = new CouponsService();
  readonly controllers = [new CouponsController(this.service)];
}
