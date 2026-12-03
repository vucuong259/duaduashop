import mongoose, { Document, Schema } from 'mongoose';

export interface DivisionData {
  id: string;
  code: string;
  name: string;
  departmentId: string;
  departmentName?: string;
  description?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DivisionDocument extends Document {
  code: string;
  name: string;
  departmentId: mongoose.Types.ObjectId;
  departmentName?: string;
  description?: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const divisionSchema = new Schema<DivisionDocument>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    departmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
      index: true,
    },
    departmentName: { type: String, trim: true },
    description: { type: String, trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

divisionSchema.index({ departmentId: 1, name: 1 }, { unique: true });

export const DivisionModel = mongoose.model<DivisionDocument>('Division', divisionSchema);

export function serializeDivision(doc: DivisionDocument): DivisionData {
  return {
    id: doc._id.toString(),
    code: doc.code,
    name: doc.name,
    departmentId: doc.departmentId.toString(),
    departmentName: doc.departmentName,
    description: doc.description,
    active: doc.active,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
