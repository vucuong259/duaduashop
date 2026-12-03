import mongoose, { Document, Schema } from 'mongoose';

export type StockMovementType =
  | 'import'
  | 'export'
  | 'adjustment'
  | 'order_sale'
  | 'order_cancel';

export interface StockMovementData {
  id: string;
  productId: string;
  productName: string;
  type: StockMovementType;
  quantityChange: number;
  stockAfter: number;
  orderId?: mongoose.Types.ObjectId;
  purchaseOrderId?: mongoose.Types.ObjectId;
  referenceCode?: string;
  note: string;
  createdBy: string;
  createdAt: string;
}

export interface StockMovementDocument extends Document {
  productId: mongoose.Types.ObjectId;
  productName: string;
  type: StockMovementType;
  quantityChange: number;
  stockAfter: number;
  orderId?: mongoose.Types.ObjectId;
  purchaseOrderId?: mongoose.Types.ObjectId;
  referenceCode?: string;
  note: string;
  createdBy: string;
  createdAt: Date;
}

const stockMovementSchema = new Schema<StockMovementDocument>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    productName: { type: String, required: true },
    type: {
      type: String,
      enum: ['import', 'export', 'adjustment', 'order_sale', 'order_cancel'],
      required: true,
    },
    quantityChange: { type: Number, required: true },
    stockAfter: { type: Number, required: true, min: 0 },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', index: true },
    purchaseOrderId: { type: Schema.Types.ObjectId, ref: 'PurchaseOrder', index: true },
    referenceCode: { type: String, trim: true },
    note: { type: String, default: '', trim: true },
    createdBy: { type: String, default: 'Hệ thống' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const StockMovementModel = mongoose.model<StockMovementDocument>(
  'StockMovement',
  stockMovementSchema
);

export function serializeStockMovement(doc: StockMovementDocument): StockMovementData {
  return {
    id: doc._id.toString(),
    productId: doc.productId.toString(),
    productName: doc.productName,
    type: doc.type,
    quantityChange: doc.quantityChange,
    stockAfter: doc.stockAfter,
    referenceCode: doc.referenceCode,
    note: doc.note,
    createdBy: doc.createdBy,
    createdAt: doc.createdAt.toISOString(),
  };
}
