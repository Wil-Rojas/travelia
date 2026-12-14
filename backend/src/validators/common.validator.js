import { z } from 'zod';

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive('El identificador debe ser un entero positivo.'),
});

export const searchQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  cityId: z.coerce.number().int().positive().optional(),
  countryId: z.coerce.number().int().positive().optional(),
});