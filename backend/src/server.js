import 'dotenv/config';
import {pathToFileURL} from 'node:url';
import {createApp} from './app.js';

// Modo seguro para comprobar HTTP y Nodemon sin abrir MySQL.
// En ejecución normal se monta la API existente; business.js conserva sus rutas.
const httpOnly=process.env.TRAVELIA_HTTP_ONLY==='true';
// Sesión 5: únicamente contra una base temporal aislada y solo en loopback.
// El CRUD de práctica nunca se monta en la base definitiva.
const session05=process.env.TRAVELIA_SESSION05==='true';
const prismaBusiness=process.env.TRAVELIA_PRISMA_BACKEND==='true';
const authorizedCutover=process.env.TRAVELIA_PRISMA_CUTOVER_APPROVED==='travelia_bd'&&process.env.DB_NAME==='travelia_bd';
if(process.env.DB_NAME==='travelia_bd'&&!prismaBusiness&&!httpOnly)
  throw new Error('travelia_bd requiere el backend Prisma: no inicializar tablas heredadas.');
if(prismaBusiness && (httpOnly || !authorizedCutover&&(!/^travelia_test_[a-f0-9]+$/.test(process.env.DB_NAME||'')||process.env.NODE_ENV==='production')))
  throw new Error('Backend Prisma completo: solo base temporal o corte definitivo expresamente autorizado.');
if(session05 && (!httpOnly || process.env.NODE_ENV==='production' || !/^travelia_test_[a-f0-9]+$/.test(process.env.DB_NAME||'') || process.env.DATABASE_NAME && process.env.DATABASE_NAME!==process.env.DB_NAME))
  throw new Error('Modo sesión 5 permitido solo en desarrollo, HTTP_ONLY y base temporal travelia_test_*.');
const business=httpOnly?null:await import('./business.js');
const academicPrisma=session05?await import('./modules/attractions/attractions.prisma.routes.js'):null;
export const app=business?.app||createApp({
  registerBusinessRoutes:academicPrisma?app=>app.use('/api/attractions',academicPrisma.prismaRouter):undefined,
  databaseReady:session05
});
const port=Number(process.env.PORT||4000);

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
   const listening=()=>console.log(`TRAVELIA API lista: http://localhost:${port}${session05?' · Prisma en base temporal aislada':httpOnly?' · Solo HTTP (sin MySQL ni rutas de negocio)':' · MySQL/MariaDB'}`);
  // La práctica CRUD solo escucha loopback, incluso si el entorno de desarrollo se ejecuta en una red.
    const loopbackOnly = process.env.NODE_ENV !== 'production' && (prismaBusiness || (httpOnly && (process.env.TRAVELIA_SESSION04 === 'true' || session05)));
    const server = loopbackOnly ? app.listen(port, '127.0.0.1', listening) : app.listen(port, listening);
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{
   server.close(async()=>{
    try {await business?.closeDatabase?.();if(session05)(await import('./config/prisma.js')).closePrisma && await (await import('./config/prisma.js')).closePrisma();}
    finally {process.exit(0);}
   });
  setTimeout(()=>process.exit(0),3000).unref();
 });
}
