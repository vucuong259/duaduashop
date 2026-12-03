import mongoose, { Document, Schema } from 'mongoose';

export interface ReviewData {
  id: string;
  productId: string;
  userId?: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ReviewDocument extends Document {
  productId: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: Date;
}

const reviewSchema = new Schema<ReviewDocument>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    authorName: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const ReviewModel = mongoose.model<ReviewDocument>('Review', reviewSchema);

export function serializeReview(doc: ReviewDocument): ReviewData {
  return {
    id: doc._id.toString(),
    productId: doc.productId.toString(),
    userId: doc.userId?.toString(),
    authorName: doc.authorName,
    rating: doc.rating,
    comment: doc.comment,
    createdAt: doc.createdAt.toISOString(),
  };
}
