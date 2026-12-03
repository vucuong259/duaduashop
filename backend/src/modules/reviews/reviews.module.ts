import { AppModuleDefinition } from '../../core';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';

export class ReviewsModule implements AppModuleDefinition {
  readonly service = new ReviewsService();
  readonly controllers = [new ReviewsController(this.service)];
}
