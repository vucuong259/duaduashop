import { AppModuleDefinition } from '../../core';
import { MasterDataController } from './master-data.controller';
import { MasterDataService } from './master-data.service';

export class MasterDataModule implements AppModuleDefinition {
  readonly service = new MasterDataService();
  readonly controllers = [new MasterDataController(this.service)];
}
