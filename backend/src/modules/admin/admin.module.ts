import { AppModuleDefinition } from '../../core';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

export class AdminModule implements AppModuleDefinition {
  readonly service = new AdminService();
  readonly controllers = [new AdminController(this.service)];
}
