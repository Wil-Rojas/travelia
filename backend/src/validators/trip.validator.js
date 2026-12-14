import { z } from 'zod';

export const createTripSchema = z.object({
  nombre: z.string().trim().min(2, 'El nombre del viaje es obligatorio.').max(160),
  descripcion: z.string().trim().max(2000).optional().nullable(),
  fecha_inicio: z.string().optional().nullable(),
  fecha_fin: z.string().optional().nullable(),
  estado: z.enum(['BORRADOR', 'PLANIFICADO', 'COMPLETADO']).optional(),
});

export const addStopSchema = z.object({
  id_ciudad: z.coerce.number().int().positive('Debes seleccionar una ciudad válida.'),
  id_atractivo: z.coerce.number().int().positive().optional().nullable(),
  orden: z.coerce.number().int().positive().optional(),
  fecha_visita: z.string().optional().nullable(),
  notas: z.string().trim().max(1000).optional().nullable(),
});

export const reorderStopsSchema = z.object({
  paradas: z.array(
    z.object({
      id: z.coerce.number().int().positive(),
      orden: z.coerce.number().int().positive(),
      fecha_visita: z.string().optional().nullable(),
    })
  ).min(1, 'Debes enviar al menos una parada para reordenar.'),
});