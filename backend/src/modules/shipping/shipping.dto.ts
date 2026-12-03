import { z } from 'zod';

export const createShipmentSchema = z.object({
  orderId: z.string().min(1),
  carrier: z.enum(['GHN', 'GHTK', 'Viettel Post', 'J&T Express', 'Nội bộ']),
  note: z.string().trim().optional(),
});

export const updateShipmentStatusSchema = z.object({
  status: z.enum(['ready', 'picked_up', 'in_transit', 'delivered', 'returned']),
  note: z.string().trim().optional(),
});

export type CreateShipmentDto = z.infer<typeof createShipmentSchema>;
export type UpdateShipmentStatusDto = z.infer<typeof updateShipmentStatusSchema>;
