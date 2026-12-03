import { AppModuleDefinition } from '../../core';
import { FinanceService } from '../finance/finance.service';
import { HrController } from './hr.controller';
import { HrService } from './hr.service';

export class HrModule implements AppModuleDefinition {
  readonly service: HrService;
  readonly controllers: object[];

  constructor(financeService: FinanceService) {
    this.service = new HrService(financeService);
    this.controllers = [new HrController(this.service)];
  }
}
