import { z } from 'zod';

export const createEmployeeSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên phải có ít nhất 2 ký tự'),
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
  phone: z.string().trim().min(8, 'Số điện thoại không hợp lệ'),
  departmentId: z.string().optional(),
  department: z.string().trim().min(1).optional(),
  divisionId: z.string().nullable().optional(),
  userId: z.string().nullable().optional(),
  position: z.string().trim().min(2, 'Vui lòng nhập chức vụ'),
  baseSalary: z.number().nonnegative('Lương cơ bản không hợp lệ'),
  status: z.enum(['active', 'on_leave', 'inactive']).default('active'),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

export const createPayrollSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Tháng phải có dạng YYYY-MM'),
  employeeId: z.string().min(1),
  bonus: z.number().min(0).default(0),
  deduction: z.number().min(0).default(0),
});

export type CreateEmployeeDto = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeDto = z.infer<typeof updateEmployeeSchema>;
export type CreatePayrollDto = z.infer<typeof createPayrollSchema>;
