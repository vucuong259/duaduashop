import { AppModuleDefinition } from '../../core';
import { FinanceService } from '../finance/finance.service';
import { ShippingController } from './shipping.controller';
import { ShippingService } from './shipping.service';

export class ShippingModule implements AppModuleDefinition {
  readonly service: ShippingService;
  readonly controllers: object[];

  constructor(financeService: FinanceService) {
    this.service = new ShippingService(financeService);
    this.controllers = [new ShippingController(this.service)];
  }
}
