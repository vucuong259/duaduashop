import { z } from 'zod';

export const createLandingPageSchema = z.object({
  title: z.string().trim().min(2, 'Tiêu đề phải có ít nhất 2 ký tự'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug chỉ gồm chữ thường, số và dấu gạch ngang (-)'),
  htmlTemplate: z.string().min(1, 'Nội dung HTML không được để trống'),
  defaultVariables: z.record(z.string(), z.string()).default({}),
  published: z.boolean().default(true),
});

export const updateLandingPageSchema = createLandingPageSchema.partial();

export type CreateLandingPageDto = z.infer<typeof createLandingPageSchema>;
export type UpdateLandingPageDto = z.infer<typeof updateLandingPageSchema>;
