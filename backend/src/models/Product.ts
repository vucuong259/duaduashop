import mongoose, { Document, Schema } from 'mongoose';
import { Product } from '../types';

export interface ProductDocument extends Document {
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice?: number;
  categoryId?: mongoose.Types.ObjectId;
  category: string;
  imageUrl: string;
  stock: number;
  rating: number;
  reviewCount: number;
  featured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<ProductDocument>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, min: 0 },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', index: true },
    category: { type: String, required: true, trim: true, index: true },
    imageUrl: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, min: 0 },
    rating: { type: Number, default: 5.0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const ProductModel = mongoose.model<ProductDocument>('Product', productSchema);

export function serializeProduct(doc: ProductDocument): Product {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    price: doc.price,
    originalPrice: doc.originalPrice,
    categoryId: doc.categoryId?.toString(),
    category: doc.category,
    imageUrl: doc.imageUrl,
    stock: doc.stock,
    rating: doc.rating,
    reviewCount: doc.reviewCount,
    featured: doc.featured,
    createdAt: doc.createdAt.toISOString(),
  };
}
