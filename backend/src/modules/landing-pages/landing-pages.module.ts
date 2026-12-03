import { AppModuleDefinition } from '../../core';
import { LandingPagesController } from './landing-pages.controller';
import { LandingPagesService } from './landing-pages.service';

export class LandingPagesModule implements AppModuleDefinition {
  readonly service = new LandingPagesService();
  readonly controllers = [new LandingPagesController(this.service)];
}
