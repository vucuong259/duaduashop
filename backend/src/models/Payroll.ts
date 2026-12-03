import mongoose, { Document, Schema } from 'mongoose';

export type PayrollStatus = 'pending' | 'paid';

export interface PayrollData {
  id: string;
  month: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  baseSalary: number;
  bonus: number;
  deduction: number;
  netSalary: number;
  status: PayrollStatus;
  paidAt?: string;
  createdAt: string;
}

export interface PayrollDocument extends Document {
  month: string;
  employeeId: mongoose.Types.ObjectId;
  departmentId?: mongoose.Types.ObjectId;
  divisionId?: mongoose.Types.ObjectId;
  employeeCode: string;
  employeeName: string;
  baseSalary: number;
  bonus: number;
  deduction: number;
  netSalary: number;
  status: PayrollStatus;
  paidAt?: Date;
  createdAt: Date;
}

const payrollSchema = new Schema<PayrollDocument>(
  {
    month: { type: String, required: true, index: true },
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department', index: true },
    divisionId: { type: Schema.Types.ObjectId, ref: 'Division', index: true },
    employeeCode: { type: String, required: true },
    employeeName: { type: String, required: true },
    baseSalary: { type: Number, required: true, min: 0 },
    bonus: { type: Number, default: 0, min: 0 },
    deduction: { type: Number, default: 0, min: 0 },
    netSalary: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['pending', 'paid'], default: 'pending' },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

payrollSchema.index({ month: 1, employeeId: 1 }, { unique: true });

export const PayrollModel = mongoose.model<PayrollDocument>('Payroll', payrollSchema);

export function serializePayroll(doc: PayrollDocument): PayrollData {
  return {
    id: doc._id.toString(),
    month: doc.month,
    employeeId: doc.employeeId.toString(),
    employeeCode: doc.employeeCode,
    employeeName: doc.employeeName,
    baseSalary: doc.baseSalary,
    bonus: doc.bonus,
    deduction: doc.deduction,
    netSalary: doc.netSalary,
    status: doc.status,
    paidAt: doc.paidAt?.toISOString(),
    createdAt: doc.createdAt.toISOString(),
  };
}
