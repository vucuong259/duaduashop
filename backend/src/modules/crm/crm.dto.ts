import { z } from 'zod';

export const updateCustomerProfileSchema = z.object({
  name: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  segment: z.enum(['new', 'regular', 'vip']).optional(),
  tags: z.array(z.string().trim()).optional(),
  notes: z.string().trim().optional(),
  markContacted: z.boolean().optional(),
});

export type UpdateCustomerProfileDto = z.infer<typeof updateCustomerProfileSchema>;
