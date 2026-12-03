import { AppModuleDefinition } from '../../core';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';

export class FinanceModule implements AppModuleDefinition {
  readonly service = new FinanceService();
  readonly controllers = [new FinanceController(this.service)];
}
