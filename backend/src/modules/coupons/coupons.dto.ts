import { z } from 'zod';

export const createCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, 'Mã giảm giá phải có ít nhất 3 ký tự')
    .toUpperCase()
    .regex(/^[A-Z0-9_-]+$/, 'Mã giảm giá chỉ gồm chữ, số, - và _'),
  description: z.string().trim().min(3, 'Mô tả không được để trống'),
  discountType: z.enum(['percent', 'fixed']),
  discountValue: z.number().positive('Giá trị giảm phải lớn hơn 0'),
  minOrderValue: z.number().min(0).default(0),
  maxDiscount: z.number().positive().optional(),
  usageLimit: z.number().int().positive().optional(),
  active: z.boolean().default(true),
  expiresAt: z.string().optional(),
});

export const updateCouponSchema = createCouponSchema.partial().extend({
  expiresAt: z.string().nullable().optional(),
});

export const validateCouponSchema = z.object({
  code: z.string().trim().min(1, 'Vui lòng nhập mã giảm giá').toUpperCase(),
  subtotal: z.number().nonnegative(),
});

export type CreateCouponDto = z.infer<typeof createCouponSchema>;
export type UpdateCouponDto = z.infer<typeof updateCouponSchema>;
export type ValidateCouponDto = z.infer<typeof validateCouponSchema>;
