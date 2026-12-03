import { z, ZodTypeAny } from 'zod';
import { BadRequestException } from './exceptions';

export function validateDto<S extends ZodTypeAny>(
  schema: S,
  payload: unknown,
  fallbackMsg?: string
): z.output<S> {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new BadRequestException(
      parsed.error.issues[0]?.message || fallbackMsg || 'Dữ liệu không hợp lệ.'
    );
  }
  return parsed.data as z.output<S>;
}
