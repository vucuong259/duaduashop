import { z } from 'zod';

export const updateUserRoleSchema = z.object({
  role: z.enum(['customer', 'admin']),
});

export type UpdateUserRoleDto = z.infer<typeof updateUserRoleSchema>;
