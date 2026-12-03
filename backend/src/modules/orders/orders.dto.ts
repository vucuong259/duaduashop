import { z } from 'zod';

export const createOrderSchema = z.object({
  customerEmail: z.string().trim().email('Email liên hệ không hợp lệ'),
  shipping: z.object({
    fullName: z.string().trim().min(2, 'Vui lòng nhập họ tên người nhận'),
    phone: z.string().trim().min(9, 'Số điện thoại không hợp lệ'),
    address: z.string().trim().min(5, 'Vui lòng nhập địa chỉ giao hàng'),
    city: z.string().trim().min(2, 'Vui lòng nhập tỉnh/thành phố'),
    note: z.string().trim().optional(),
  }),
  channel: z.enum(['web', 'pos', 'social', 'landing_page']).default('web'),
  paymentMethod: z.enum(['cod', 'bank_transfer', 'cash']).default('cod'),
  couponCode: z.string().trim().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive('Số lượng phải lớn hơn 0'),
      })
    )
    .min(1, 'Giỏ hàng không được trống'),
});

export const createPosOrderSchema = createOrderSchema.extend({
  channel: z.enum(['pos', 'social', 'web', 'landing_page']).default('pos'),
  paymentMethod: z.enum(['cash', 'bank_transfer', 'cod']).default('cash'),
  paymentStatus: z.enum(['paid', 'unpaid']).default('paid'),
  markDelivered: z.boolean().default(true),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'shipping', 'delivered', 'cancelled']),
});

export const updatePaymentStatusSchema = z.object({
  paymentStatus: z.enum(['unpaid', 'paid', 'refunded']),
});

export type CreateOrderDto = z.infer<typeof createOrderSchema>;
export type CreatePosOrderDto = z.infer<typeof createPosOrderSchema>;
export type UpdateOrderStatusDto = z.infer<typeof updateOrderStatusSchema>;
export type UpdatePaymentStatusDto = z.infer<typeof updatePaymentStatusSchema>;
