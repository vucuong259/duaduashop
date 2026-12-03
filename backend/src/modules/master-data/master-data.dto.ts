import { z } from 'zod';

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Tên danh mục phải có ít nhất 2 ký tự'),
  description: z.string().trim().optional(),
  parentId: z.string().nullable().optional(),
  active: z.boolean().default(true),
});

export const updateCategorySchema = categorySchema.partial();

export const departmentSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Mã phòng ban phải có ít nhất 2 ký tự')
    .toUpperCase()
    .regex(/^[A-Z0-9_-]+$/, 'Mã phòng ban chỉ gồm chữ in hoa, số, - và _'),
  name: z.string().trim().min(2, 'Tên phòng ban phải có ít nhất 2 ký tự'),
  description: z.string().trim().optional(),
  active: z.boolean().default(true),
});

export const updateDepartmentSchema = departmentSchema.partial();

export const divisionSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Mã bộ phận phải có ít nhất 2 ký tự')
    .toUpperCase()
    .regex(/^[A-Z0-9_-]+$/, 'Mã bộ phận chỉ gồm chữ in hoa, số, - và _'),
  name: z.string().trim().min(2, 'Tên bộ phận phải có ít nhất 2 ký tự'),
  departmentId: z.string().min(1, 'Vui lòng chọn phòng ban chủ quản'),
  description: z.string().trim().optional(),
  active: z.boolean().default(true),
});

export const updateDivisionSchema = divisionSchema.partial();

export type CreateCategoryDto = z.infer<typeof categorySchema>;
export type UpdateCategoryDto = z.infer<typeof updateCategorySchema>;
export type CreateDepartmentDto = z.infer<typeof departmentSchema>;
export type UpdateDepartmentDto = z.infer<typeof updateDepartmentSchema>;
export type CreateDivisionDto = z.infer<typeof divisionSchema>;
export type UpdateDivisionDto = z.infer<typeof updateDivisionSchema>;
