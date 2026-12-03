import { AppModuleDefinition } from '../../core';
import { CouponsService } from '../coupons/coupons.service';
import { FinanceService } from '../finance/finance.service';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

export class OrdersModule implements AppModuleDefinition {
  readonly service: OrdersService;
  readonly controllers: object[];

  constructor(financeService: FinanceService, couponsService: CouponsService) {
    this.service = new OrdersService(financeService, couponsService);
    this.controllers = [new OrdersController(this.service)];
  }
}
