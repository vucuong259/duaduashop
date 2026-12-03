import mongoose, { Document, Schema } from 'mongoose';

export interface SupplierData {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address?: string;
  active: boolean;
  createdAt: string;
}

export interface SupplierDocument extends Document {
  name: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address?: string;
  active: boolean;
  createdAt: Date;
}

const supplierSchema = new Schema<SupplierDocument>(
  {
    name: { type: String, required: true, trim: true },
    contactPerson: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    address: { type: String, trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const SupplierModel = mongoose.model<SupplierDocument>('Supplier', supplierSchema);

export function serializeSupplier(doc: SupplierDocument): SupplierData {
  return {
    id: doc._id.toString(),
    name: doc.name,
    contactPerson: doc.contactPerson,
    phone: doc.phone,
    email: doc.email,
    address: doc.address,
    active: doc.active,
    createdAt: doc.createdAt.toISOString(),
  };
}
