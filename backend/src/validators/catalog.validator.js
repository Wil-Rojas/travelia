import { z } from 'zod';

export const countrySchema = z.object({
  nombre: z.string().trim().min(2).max(120),
  codigo_iso: z.string().trim().length(3, 'El código ISO debe tener 3 caracteres (ej. PER).').toUpperCase(),
  continente: z.string().trim().min(3).max(60),
  descripcion: z.string().trim().max(2000).optional().nullable(),
  imagen_url: z.string().trim().url('URL de imagen inválida.').max(500).optional().or(z.literal('')).nullable(),
  activo: z.boolean().optional(),
});

export const citySchema = z.object({
  id_pais: z.coerce.number().int().positive('id_pais inválido.'),
  nombre: z.string().trim().min(2).max(120),
  descripcion: z.string().trim().max(3000).optional().nullable(),
  latitud: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitud: z.coerce.number().min(-180).max(180).optional().nullable(),
  altitud: z.coerce.number().int().optional().nullable(),
  dias_recomendados: z.string().trim().max(50).optional().nullable(),
  imagen_url: z.string().trim().max(500).optional().nullable(),
  activo: z.boolean().optional(),
});

export const categorySchema = z.object({
  nombre: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(80).toLowerCase(),
  descripcion: z.string().trim().max(255).optional().nullable(),
  activo: z.boolean().optional(),
});

export const attractionSchema = z.object({
  id_ciudad: z.coerce.number().int().positive('id_ciudad inválido.'),
  id_categoria: z.coerce.number().int().positive('id_categoria inválido.'),
  nombre: z.string().trim().min(2).max(160),
  descripcion: z.string().trim().min(5).max(4000),
  ubicacion: z.string().trim().min(2).max(255),
  recomendaciones: z.string().trim().max(2000).optional().nullable(),
  imagen_url: z.string().trim().max(500).optional().nullable(),
  activo: z.boolean().optional(),
});

export const experienceSchema = z.object({
  id_ciudad: z.coerce.number().int().positive('id_ciudad inválido.'),
  id_categoria: z.coerce.number().int().positive('id_categoria inválido.'),
  titulo: z.string().trim().min(2).max(160),
  descripcion: z.string().trim().min(5).max(4000),
  duracion: z.string().trim().max(60).optional().nullable(),
  precio_referencial: z.coerce.number().min(0).optional().nullable(),
  imagen_url: z.string().trim().max(500).optional().nullable(),
  activo: z.boolean().optional(),
});

export const dishSchema = z.object({
  id_ciudad: z.coerce.number().int().positive('id_ciudad inválido.'),
  nombre: z.string().trim().min(2).max(140),
  descripcion: z.string().trim().min(5).max(4000),
  ingredientes: z.string().trim().max(2000).optional().nullable(),
  imagen_url: z.string().trim().max(500).optional().nullable(),
  activo: z.boolean().optional(),
});

export const weatherSchema = z.object({
  condicion: z.string().trim().min(2).max(80),
  temperatura_actual: z.coerce.number().min(-60).max(65),
  temperatura_minima: z.coerce.number().min(-60).max(65),
  temperatura_maxima: z.coerce.number().min(-60).max(65),
  humedad: z.coerce.number().int().min(0).max(100).optional().nullable(),
  recomendacion: z.string().trim().max(1500).optional().nullable(),
});