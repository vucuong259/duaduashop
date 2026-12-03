import { z } from 'zod';

export const createFinanceEntrySchema = z.object({
  type: z.enum(['income', 'expense']),
  category: z.string().trim().min(2, 'Danh mục không được để trống'),
  amount: z.number().positive('Số tiền phải lớn hơn 0'),
  description: z.string().trim().min(2, 'Diễn giải không được để trống'),
  entryDate: z.string().optional(),
});

export type CreateFinanceEntryDto = z.infer<typeof createFinanceEntrySchema>;
