import mongoose, { Document, Schema } from 'mongoose';

export type CustomerSegment = 'new' | 'regular' | 'vip';

export interface CustomerProfileDocument extends Document {
  userId?: mongoose.Types.ObjectId;
  email: string;
  name?: string;
  phone?: string;
  segment?: CustomerSegment;
  tags: string[];
  notes: string;
  lastContactAt?: Date;
  updatedAt: Date;
}

const customerProfileSchema = new Schema<CustomerProfileDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, trim: true },
    phone: { type: String, trim: true },
    segment: { type: String, enum: ['new', 'regular', 'vip'] },
    tags: { type: [String], default: [] },
    notes: { type: String, default: '', trim: true },
    lastContactAt: { type: Date },
  },
  { timestamps: true }
);

export const CustomerProfileModel = mongoose.model<CustomerProfileDocument>(
  'CustomerProfile',
  customerProfileSchema
);
