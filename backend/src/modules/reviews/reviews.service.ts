import mongoose from 'mongoose';
import { Injectable, NotFoundException } from '../../core';
import { ProductModel } from '../../models/Product';
import { ReviewModel, serializeReview } from '../../models/Review';
import { UserModel } from '../../models/User';
import { CreateReviewDto } from './reviews.dto';

@Injectable()
export class ReviewsService {
  private async recalculateProductRating(productId: mongoose.Types.ObjectId): Promise<void> {
    const agg = await ReviewModel.aggregate<{ _id: null; avg: number; count: number }>([
      { $match: { productId } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    const stats = agg[0];
    if (stats) {
      await ProductModel.findByIdAndUpdate(productId, {
        rating: Number(stats.avg.toFixed(1)),
        reviewCount: stats.count,
      });
    } else {
      await ProductModel.findByIdAndUpdate(productId, {
        rating: 5.0,
        reviewCount: 0,
      });
    }
  }

  async listByProduct(productId: string) {
    if (!mongoose.isValidObjectId(productId)) {
      throw new NotFoundException('Không tìm thấy sản phẩm.');
    }
    const reviews = await ReviewModel.find({ productId }).sort({ createdAt: -1 });
    return reviews.map(serializeReview);
  }

  async createReview(productId: string, dto: CreateReviewDto, userId?: string) {
    if (!mongoose.isValidObjectId(productId)) {
      throw new NotFoundException('Không tìm thấy sản phẩm.');
    }
    const product = await ProductModel.findById(productId);
    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm.');
    }

    const user = userId ? await UserModel.findById(userId) : null;
    const authorName = user?.name || 'Khách hàng DuaDuaShop';

    const created = await ReviewModel.create({
      productId: product._id,
      userId: user?._id,
      authorName,
      rating: dto.rating,
      comment: dto.comment,
    });

    await this.recalculateProductRating(product._id as mongoose.Types.ObjectId);
    return serializeReview(created);
  }

  async deleteReview(id: string): Promise<void> {
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundException('Không tìm thấy đánh giá.');
    }
    const deleted = await ReviewModel.findByIdAndDelete(id);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy đánh giá.');
    }
    await this.recalculateProductRating(deleted.productId);
  }
}
