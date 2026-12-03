import mongoose, { Document, Schema } from 'mongoose';

export type EmployeeStatus = 'active' | 'on_leave' | 'inactive';

export interface EmployeeData {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string;
  departmentId?: string;
  department: string;
  divisionId?: string;
  division?: string;
  userId?: string;
  position: string;
  baseSalary: number;
  status: EmployeeStatus;
  joinedAt: string;
  createdAt: string;
}

export interface EmployeeDocument extends Document {
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string;
  departmentId?: mongoose.Types.ObjectId;
  department: string;
  divisionId?: mongoose.Types.ObjectId;
  division?: string;
  userId?: mongoose.Types.ObjectId;
  position: string;
  baseSalary: number;
  status: EmployeeStatus;
  joinedAt: Date;
  createdAt: Date;
}

const employeeSchema = new Schema<EmployeeDocument>(
  {
    employeeCode: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department', index: true },
    department: { type: String, required: true, trim: true },
    divisionId: { type: Schema.Types.ObjectId, ref: 'Division', index: true },
    division: { type: String, trim: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    position: { type: String, required: true, trim: true },
    baseSalary: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['active', 'on_leave', 'inactive'], default: 'active' },
    joinedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true }
);

export const EmployeeModel = mongoose.model<EmployeeDocument>('Employee', employeeSchema);

export function serializeEmployee(doc: EmployeeDocument): EmployeeData {
  return {
    id: doc._id.toString(),
    employeeCode: doc.employeeCode,
    fullName: doc.fullName,
    email: doc.email,
    phone: doc.phone,
    departmentId: doc.departmentId?.toString(),
    department: doc.department,
    divisionId: doc.divisionId?.toString(),
    division: doc.division,
    userId: doc.userId?.toString(),
    position: doc.position,
    baseSalary: doc.baseSalary,
    status: doc.status,
    joinedAt: doc.joinedAt.toISOString(),
    createdAt: doc.createdAt.toISOString(),
  };
}
