import { z } from 'zod';

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Ingresa un nombre de 2 a 120 caracteres.').max(120).optional(),
    nombre: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.').max(120).optional(),
    firstName: z.string().trim().min(2).max(120).optional(),
    apellido: z.string().trim().min(2).max(120).optional(),
    lastName: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email('Ingresa un correo válido.').max(254).optional(),
    correo: z.string().trim().email('Ingresa un correo válido.').max(254).optional(),
    password: z.string().min(8, 'La contraseña debe tener entre 8 y 100 caracteres.').max(100).optional(),
    contrasena: z.string().min(8).max(100).optional(),
  })
  .passthrough()
  .refine((data) => Boolean(data.name || data.nombre || data.firstName), {
    message: 'Ingresa un nombre de 2 a 120 caracteres.',
    path: ['name'],
  })
  .refine((data) => Boolean(data.email || data.correo), {
    message: 'El correo electrónico es obligatorio.',
    path: ['email'],
  })
  .refine((data) => Boolean(data.password || data.contrasena), {
    message: 'La contraseña es obligatoria.',
    path: ['password'],
  });

export const loginSchema = z
  .object({
    email: z.string().trim().email('Correo o contraseña incorrectos.').optional(),
    correo: z.string().trim().email('Correo o contraseña incorrectos.').optional(),
    password: z.string().min(1, 'La contraseña es obligatoria.').optional(),
    contrasena: z.string().min(1).optional(),
  })
  .passthrough()
  .refine((data) => Boolean(data.email || data.correo), {
    message: 'El correo electrónico es obligatorio.',
    path: ['email'],
  });