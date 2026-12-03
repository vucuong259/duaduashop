import mongoose, { Document, Schema } from 'mongoose';

export type PurchaseOrderStatus = 'draft' | 'ordered' | 'received' | 'cancelled';

export interface PurchaseOrderItem {
  productId: mongoose.Types.ObjectId;
  productName: string;
  quantity: number;
  unitCost: number;
}

export interface PurchaseOrderData {
  id: string;
  poCode: string;
  supplierId: string;
  supplierName: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    unitCost: number;
  }[];
  totalCost: number;
  status: PurchaseOrderStatus;
  note?: string;
  receivedAt?: string;
  createdAt: string;
}

export interface PurchaseOrderDocument extends Document {
  poCode: string;
  supplierId: mongoose.Types.ObjectId;
  supplierName: string;
  items: PurchaseOrderItem[];
  totalCost: number;
  status: PurchaseOrderStatus;
  note?: string;
  receivedAt?: Date;
  createdAt: Date;
}

const purchaseItemSchema = new Schema<PurchaseOrderItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitCost: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const purchaseOrderSchema = new Schema<PurchaseOrderDocument>(
  {
    poCode: { type: String, required: true, unique: true, index: true },
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true },
    supplierName: { type: String, required: true },
    items: { type: [purchaseItemSchema], required: true },
    totalCost: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['draft', 'ordered', 'received', 'cancelled'],
      default: 'ordered',
    },
    note: { type: String, trim: true },
    receivedAt: { type: Date },
  },
  { timestamps: true }
);

export const PurchaseOrderModel = mongoose.model<PurchaseOrderDocument>(
  'PurchaseOrder',
  purchaseOrderSchema
);

export function serializePurchaseOrder(doc: PurchaseOrderDocument): PurchaseOrderData {
  return {
    id: doc._id.toString(),
    poCode: doc.poCode,
    supplierId: doc.supplierId.toString(),
    supplierName: doc.supplierName,
    items: doc.items.map((item) => ({
      productId: item.productId.toString(),
      productName: item.productName,
      quantity: item.quantity,
      unitCost: item.unitCost,
    })),
    totalCost: doc.totalCost,
    status: doc.status,
    note: doc.note,
    receivedAt: doc.receivedAt?.toISOString(),
    createdAt: doc.createdAt.toISOString(),
  };
}
