import mongoose, { Document, Schema } from 'mongoose';

export type DiscountType = 'percent' | 'fixed';

export interface CouponData {
  id: string;
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  usageLimit?: number;
  usedCount: number;
  active: boolean;
  expiresAt?: string;
  createdAt: string;
}

export interface CouponDocument extends Document {
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  usageLimit?: number;
  usedCount: number;
  active: boolean;
  expiresAt?: Date;
  createdAt: Date;
}

const couponSchema = new Schema<CouponDocument>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    description: { type: String, required: true, trim: true },
    discountType: { type: String, enum: ['percent', 'fixed'], required: true },
    discountValue: { type: Number, required: true, min: 1 },
    minOrderValue: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, min: 0 },
    usageLimit: { type: Number, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
    expiresAt: { type: Date },
  },
  { timestamps: true }
);

export const CouponModel = mongoose.model<CouponDocument>('Coupon', couponSchema);

export function serializeCoupon(doc: CouponDocument): CouponData {
  return {
    id: doc._id.toString(),
    code: doc.code,
    description: doc.description,
    discountType: doc.discountType,
    discountValue: doc.discountValue,
    minOrderValue: doc.minOrderValue,
    maxDiscount: doc.maxDiscount,
    usageLimit: doc.usageLimit,
    usedCount: doc.usedCount,
    active: doc.active,
    expiresAt: doc.expiresAt?.toISOString(),
    createdAt: doc.createdAt.toISOString(),
  };
}
