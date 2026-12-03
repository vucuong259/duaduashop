import { z } from 'zod';

export const createSupplierSchema = z.object({
  name: z.string().trim().min(2, 'Tên nhà cung cấp phải có ít nhất 2 ký tự'),
  contactPerson: z.string().trim().min(2, 'Vui lòng nhập người liên hệ'),
  phone: z.string().trim().min(8, 'Số điện thoại không hợp lệ'),
  email: z.string().trim().email('Email không hợp lệ').optional().or(z.literal('')),
  address: z.string().trim().optional(),
});

export const createPurchaseOrderSchema = z.object({
  supplierId: z.string().min(1, 'Vui lòng chọn nhà cung cấp'),
  note: z.string().trim().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive('Số lượng nhập phải lớn hơn 0'),
        unitCost: z.number().positive('Đơn giá nhập phải lớn hơn 0'),
      })
    )
    .min(1, 'Đơn nhập hàng phải có ít nhất 1 sản phẩm'),
});

export const updatePoStatusSchema = z.object({
  status: z.enum(['draft', 'ordered', 'received', 'cancelled']),
});

export type CreateSupplierDto = z.infer<typeof createSupplierSchema>;
export type CreatePurchaseOrderDto = z.infer<typeof createPurchaseOrderSchema>;
export type UpdatePoStatusDto = z.infer<typeof updatePoStatusSchema>;
