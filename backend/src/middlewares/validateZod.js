import { ZodError } from 'zod';

/**
 * Middleware reutilizable para validar body, params y query con Zod.
 * @param {{ body?: import('zod').ZodTypeAny, params?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny }} schemas
 * @param {number} statusCode Código HTTP ante error de esquema (422 o 400).
 */
export function validateZod(schemas = {}, statusCode = 422) {
  return (req, res, next) => {
    try {
      if (schemas.params) {
        req.params = schemas.params.parse(req.params);
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query);
      }
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      return next();
    } catch (error) {
      if (error instanceof ZodError) {
        const issues = error.issues.map((issue) => ({
          campo: issue.path.join('.') || 'general',
          mensaje: issue.message,
        }));

        return res.status(statusCode).json({
          success: false,
          message: 'Error de validación en los datos enviados.',
          error: issues[0]?.mensaje || 'Datos inválidos.',
          errors: issues,
        });
      }
      return next(error);
    }
  };
}
