import { AppModuleDefinition } from '../../core';
import { CrmController } from './crm.controller';
import { CrmService } from './crm.service';

export class CrmModule implements AppModuleDefinition {
  readonly service = new CrmService();
  readonly controllers = [new CrmController(this.service)];
}
