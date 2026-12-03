import { z } from 'zod';

export const createReviewSchema = z.object({
  rating: z.number().int().min(1, 'Đánh giá từ 1 đến 5 sao').max(5, 'Đánh giá tối đa 5 sao'),
  comment: z.string().trim().min(5, 'Nội dung đánh giá phải có ít nhất 5 ký tự'),
});

export type CreateReviewDto = z.infer<typeof createReviewSchema>;
