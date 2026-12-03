import { z } from 'zod';

export const adjustStockSchema = z.object({
  productId: z.string().min(1),
  type: z.enum(['import', 'export', 'adjustment']),
  quantity: z.number().int().positive('Số lượng phải lớn hơn 0'),
  note: z.string().trim().min(2, 'Vui lòng nhập lý do điều chỉnh kho'),
});

export type AdjustStockDto = z.infer<typeof adjustStockSchema>;
