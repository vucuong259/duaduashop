import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Tên sản phẩm phải có ít nhất 2 ký tự'),
  description: z.string().trim().min(10, 'Mô tả phải có ít nhất 10 ký tự'),
  price: z.number().positive('Giá sản phẩm phải lớn hơn 0'),
  originalPrice: z.number().positive().optional(),
  categoryId: z.string().optional(),
  category: z.string().trim().min(1, 'Danh mục không được để trống').optional(),
  imageUrl: z.string().trim().url('URL hình ảnh không hợp lệ'),
  stock: z.number().int().min(0, 'Số lượng tồn kho không hợp lệ'),
  featured: z.boolean().optional(),
});

export const updateProductSchema = createProductSchema.partial().extend({
  originalPrice: z.number().positive().nullable().optional(),
});

export type CreateProductDto = z.infer<typeof createProductSchema>;
export type UpdateProductDto = z.infer<typeof updateProductSchema>;

export interface ProductQueryDto {
  search?: string;
  category?: string;
  categoryId?: string;
  sort?: string;
  featured?: string;
}
