import express from 'express';
import cors from 'cors';
import { registerRoutes } from './routes/index.js';

// Construir la aplicación no importa database.js ni abre conexiones.
// Las rutas de negocio se registran desde business.js solo en el arranque completo.
export function createApp({ registerBusinessRoutes = () => {}, clientUrl = process.env.CLIENT_URL, databaseReady = false } = {}) {
  const app = express();
  app.disable('x-powered-by');
  const origins = (clientUrl || 'http://localhost:5173,http://localhost:4173').split(',').map(value => value.trim()).filter(Boolean);
  app.use(cors({ origin(origin, callback) {
    if (!origin || origins.includes(origin) || (!clientUrl && /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin))) return callback(null, true);
    return callback(new Error('Origen no permitido por CORS.'));
  } }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); res.set('X-Content-Type-Options', 'nosniff'); next(); });
  registerRoutes(app, registerBusinessRoutes, {databaseReady});
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint no encontrado.' }));
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'El formulario no contiene JSON válido.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'El formulario es demasiado grande.' });
    if (err.message === 'Origen no permitido por CORS.') return res.status(403).json({ error: 'Origen no autorizado.' });
    console.error('Error interno:', err.code || err.name);
    return res.status(500).json({ error: 'Ocurrió un error interno.' });
  });
  return app;
}
