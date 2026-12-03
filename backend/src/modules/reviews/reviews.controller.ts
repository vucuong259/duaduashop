import { Request, Response } from 'express';
import {
  AdminGuard,
  AuthenticatedRequest,
  AuthGuard,
  Controller,
  Delete,
  Get,
  Post,
  UseGuards,
  validateDto,
} from '../../core';
import { createReviewSchema } from './reviews.dto';
import { ReviewsService } from './reviews.service';

@Controller('/api/reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get('/product/:productId')
  async listByProduct(req: Request, res: Response) {
    const reviews = await this.reviewsService.listByProduct(req.params.productId);
    res.json({ reviews });
  }

  @Post('/product/:productId')
  @UseGuards(AuthGuard)
  async create(req: AuthenticatedRequest, res: Response) {
    const dto = validateDto(createReviewSchema, req.body);
    const review = await this.reviewsService.createReview(
      req.params.productId,
      dto,
      req.user?.userId
    );
    res.status(201).json({ review });
  }

  @Delete('/:id')
  @UseGuards(AuthGuard, AdminGuard)
  async remove(req: Request, res: Response) {
    await this.reviewsService.deleteReview(req.params.id);
    res.json({ message: 'Đã xóa đánh giá.' });
  }
}
