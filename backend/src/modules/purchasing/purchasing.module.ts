import { AppModuleDefinition } from '../../core';
import { FinanceService } from '../finance/finance.service';
import { PurchasingController } from './purchasing.controller';
import { PurchasingService } from './purchasing.service';

export class PurchasingModule implements AppModuleDefinition {
  readonly service: PurchasingService;
  readonly controllers: object[];

  constructor(financeService: FinanceService) {
    this.service = new PurchasingService(financeService);
    this.controllers = [new PurchasingController(this.service)];
  }
}
