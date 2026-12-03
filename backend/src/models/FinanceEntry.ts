import mongoose, { Document, Schema } from 'mongoose';

export type FinanceEntryType = 'income' | 'expense';

export interface FinanceEntryData {
  id: string;
  entryCode: string;
  type: FinanceEntryType;
  category: string;
  amount: number;
  description: string;
  referenceKey?: string;
  entryDate: string;
  createdAt: string;
}

export interface FinanceEntryDocument extends Document {
  entryCode: string;
  type: FinanceEntryType;
  category: string;
  amount: number;
  description: string;
  referenceKey?: string;
  orderId?: mongoose.Types.ObjectId;
  purchaseOrderId?: mongoose.Types.ObjectId;
  payrollId?: mongoose.Types.ObjectId;
  entryDate: Date;
  createdAt: Date;
}

const financeEntrySchema = new Schema<FinanceEntryDocument>(
  {
    entryCode: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: ['income', 'expense'], required: true, index: true },
    category: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    description: { type: String, required: true, trim: true },
    referenceKey: { type: String, unique: true, sparse: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', index: true },
    purchaseOrderId: { type: Schema.Types.ObjectId, ref: 'PurchaseOrder', index: true },
    payrollId: { type: Schema.Types.ObjectId, ref: 'Payroll', index: true },
    entryDate: { type: Date, default: () => new Date() },
  },
  { timestamps: true }
);

export const FinanceEntryModel = mongoose.model<FinanceEntryDocument>(
  'FinanceEntry',
  financeEntrySchema
);

export function serializeFinanceEntry(doc: FinanceEntryDocument): FinanceEntryData {
  return {
    id: doc._id.toString(),
    entryCode: doc.entryCode,
    type: doc.type,
    category: doc.category,
    amount: doc.amount,
    description: doc.description,
    referenceKey: doc.referenceKey,
    entryDate: doc.entryDate.toISOString(),
    createdAt: doc.createdAt.toISOString(),
  };
}
