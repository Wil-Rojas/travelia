// Capturas de FUENTES REALES mostradas en Chromium: ni VS Code, ni Postman,
// ni una terminal simulada. Las salidas Prisma/HTTP se leen del log auténtico
// grabado al ejecutar las operaciones sobre la base temporal.
import {chromium} from '@playwright/test';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';

const root=path.resolve('.');
const dir=path.join(root,'evidencias/sesion05');
const text=async filename=>readFile(path.join(root,filename),'utf8');
const schema=await text('backend/prisma/schema.prisma');
const log=await text('evidencias/sesion05/ejecucion-temporal.log');
const metadata=JSON.parse(await text('evidencias/sesion05/inspeccion-metadatos.json'));
const service=await text('backend/src/modules/attractions/attractions.prisma.service.js');
const controller=await text('backend/src/modules/attractions/attractions.prisma.controller.js');
const lock=JSON.parse(await text('package-lock.json'));
const packageInfo=['prisma','@prisma/client','@prisma/adapter-mariadb']
  .map(name=>`${name}@${lock.packages[`node_modules/${name}`].version} (package-lock.json real)`).join('\n');
const projectFiles=['backend/prisma/schema.prisma','backend/prisma/seed.js',
  'backend/prisma/migrations/20261205170348_init_travelia_schema/migration.sql',
  'backend/prisma.config.ts','backend/generated/prisma/client.js','backend/src/config/prisma.js',
  'backend/src/modules/attractions/attractions.prisma.service.js'];
const verifiedFiles=(await Promise.all(projectFiles.map(async filename=>
  `${filename} (${(await stat(path.join(root,filename))).size} bytes; archivo verificado)`))).join('\n');
function section(source,begin,end){
  const start=source.indexOf(begin);
  const finish=end?source.indexOf(end,start+begin.length):source.length;
  if(start<0||finish<0)throw new Error(`Sección real ausente: ${begin}`);
  return source.slice(start,finish).trim();
}
function model(name){return section(schema,`model ${name} {`,'\n}').concat('\n}');}
const files={
  '02-base-datos.png': ['5.1 · Inspección SQL de ecoturismo_db',
    'Metadatos reales de information_schema (solo lectura; NO phpMyAdmin).',
    `Base: ${metadata.database.nombre}\nServidor: ${metadata.database.version}\nCodificación: ${metadata.database.codificacion}\nIntercalación actual: ${metadata.database.intercalacion}\n\nTablas y conteos:\n${metadata.counts.map(item=>`${item.tabla.padEnd(25)} ${item.registros}`).join('\n')}\n\nClaves foráneas existentes: ${metadata.relations.length}`],
  '03-instalacion-prisma.png':['5.2 · Versiones npm instaladas','Versiones fijadas en package-lock.json; npm ls se ejecutó por separado.',packageInfo],
  '05-estructura-backend.png':['5.3 · Estructura Prisma','Rutas comprobadas con fs.stat; generated/prisma está excluido de Git.',verifiedFiles],
  '06-env-example.png':['6.1 · Plantilla de entorno','Archivo backend/.env.example; jamás el .env privado.',(await text('backend/.env.example')).split('\n').slice(0,30).join('\n')],
  '07-prisma-config.png':['6.2 · Configuración Prisma 7','Código fuente original backend/prisma.config.ts.',await text('backend/prisma.config.ts')],
  '08-generator-datasource.png':['6.3 · Generador y datasource','Fuente backend/prisma/schema.prisma; cliente JS ESM generado.',schema.split('enum UserRole')[0]],
  '09-schema-user-country.png':['7 · User y Country','Fragmentos originales del schema objetivo, validado en BD temporal.',model('User')+'\n\n'+model('Country')],
  '10-schema-city-category.png':['7 · City y Category','Fragmentos originales del schema objetivo, validado en BD temporal.',model('City')+'\n\n'+model('Category')],
  '11-schema-attraction-experience.png':['7 · Attraction y Experience','Fragmentos originales del schema objetivo, validado en BD temporal.',model('Attraction')+'\n\n'+model('Experience')],
  '12-schema-dish-weather.png':['7 · Dish y Weather','Fragmentos originales del schema objetivo, validado en BD temporal.',model('Dish')+'\n\n'+model('Weather')],
  '13-schema-trip-itinerary.png':['7 · Trip e ItineraryStop','Fragmentos originales del schema objetivo, validado en BD temporal.',model('Trip')+'\n\n'+model('ItineraryStop')],
  '14-prisma-migrate.png':['8 · Prisma migrate dev real','LOG auténtico: migración APLICADA SOLO A LA BASE TEMPORAL; no a ecoturismo_db.',
    section(log,'Ejecutando prisma migrate dev','Ejecutando prisma generate')],
  '15-prisma-generate.png':['8 · Prisma Client generado','LOG auténtico de Prisma CLI en ensayo temporal.',
    section(log,'Ejecutando prisma generate','Ejecutando prisma migrate status')],
  '16-prisma-migrations.png':['8 · SQL versionado','Archivo migration.sql REAL, extracto (no migración aplicada en ecoturismo_db).',
    (await text('backend/prisma/migrations/20261205170348_init_travelia_schema/migration.sql')).split('\n').slice(0,75).join('\n')],
  '18-conexion-prisma.png':['9 · Conexión Prisma/Node','Código backend/src/config/prisma.js; probado con MariaDB temporal.',await text('backend/src/config/prisma.js')],
  '19-service-consultas.png':['10.1 · findMany y findUnique','Código real del servicio Prisma; modo temporal de sesión 5.',section(service,'export async function getAll','export async function create')],
  '20-service-create.png':['10.1 · create','Código real del servicio Prisma.',section(service,'export async function create','export async function update')],
  '21-service-update.png':['10.1 · update','Código real del servicio Prisma.',section(service,'export async function update','export async function remove')],
  '22-service-delete.png':['10.1 · baja lógica','Código real del servicio Prisma; no borra físicamente.',section(service,'export async function remove')],
  '23-controller-async.png':['10.2 · controlador asíncrono','Código real del controlador Prisma; no simula un IDE.',controller],
  '24-controller-errores.png':['10.2 · errores P2002/P2003/P2025','Fragmento del controlador Prisma.',section(controller,'  } catch (error) {','\n  }\n};')],
  '30-persistencia-creacion.png':['11.6 · POST y SELECT antes del reinicio','LOG auténtico Node Fetch HTTP + consulta MariaDB; NO Postman.',
    section(log,'POST /api/attractions HTTP 201;','Servidor Node detenido:')],
  '31-servidor-detenido.png':['11.6 · PID anterior terminado','LOG auténtico de cierre del proceso Node temporal; no terminal simulada.',
    section(log,'Servidor Node detenido:','Servidor Node iniciado:')],
  '32-servidor-reiniciado.png':['11.6 · PID nuevo','LOG auténtico del proceso Node temporal; PID diferente.',
    section(log,'Servidor Node iniciado:','GET /api/attractions/')],
  '33-persistencia-confirmada.png':['11.6 · misma fila tras reinicio','LOG auténtico Fetch + SELECT, con fecha original intacta; NO Postman.',
    section(log,'GET /api/attractions/','\n{"base":')],
  '34-cities-prisma.png':['14 · cities con Prisma','Fuente real, ensayada en base temporal; no montada en producción.',await text('backend/src/modules/cities/cities.prisma.service.js')],
  '35-countries-prisma.png':['14 · countries con Prisma','Fuente real, ensayada en base temporal; directorio ISO público sigue internacional.',await text('backend/src/modules/countries/countries.prisma.service.js')],
  '36-dishes-prisma.png':['14 · dishes con Prisma','Fuente real, ensayada en base temporal.',await text('backend/src/modules/dishes/dishes.prisma.service.js')],
  '37-weather-prisma.png':['14 · weather con Prisma','Fuente real; lectura sin inventar clima y escritura solo con proveedor real.',await text('backend/src/modules/weather/weather.prisma.service.js')],
  '38-trips-prisma.png':['14 · trips con Prisma','Fuente real; propietario y transacción ensayados en base temporal.',await text('backend/src/modules/trips/trips.prisma.service.js')],
  '39-seed.png':['14 · seed idempotente','Fuente real y LOG auténtico de dos ejecuciones en base temporal.',
    (await text('backend/prisma/seed.js')).split('\n').slice(0,48).join('\n')+'\n\n'+
    section(log,'Ejecutando semilla idempotente','Ejecutando servicios Prisma')]
};
const browser=await chromium.launch({headless:true});
try {
  const page=await browser.newPage({viewport:{width:1680,height:1000},deviceScaleFactor:2});
  for(const [filename,[title,note,content]] of Object.entries(files)){
    await page.setContent(`<html lang="es"><meta charset="utf-8"><style>
      body{margin:0;padding:36px 46px;background:#fff;color:#1e2f25;font-family:Arial,sans-serif}
      h1{margin:0 0 8px;font-size:28px}p{font-size:16px;margin:0 0 20px;color:#53685b}
      pre{font:17px/1.42 Consolas,'Courier New',monospace;white-space:pre-wrap;
        overflow-wrap:anywhere;border:1px solid #b4c5ba;background:#f7faf8;padding:24px;margin:0;}
      footer{margin-top:14px;font-size:14px;color:#53685b}
      </style><h1></h1><p></p><pre></pre><footer>Fuente real mostrada en Chromium · NO es VS Code, Postman, Prisma Studio ni phpMyAdmin</footer></html>`);
    await page.locator('h1').evaluate((el,value)=>el.textContent=value,title);
    await page.locator('p').evaluate((el,value)=>el.textContent=value,note);
    await page.locator('pre').evaluate((el,value)=>el.textContent=value,content.replace(/\x1b\[[0-9;]*m/g,''));
    await page.screenshot({path:path.join(dir,filename),fullPage:true});
    console.log(`Captura real de fuente: ${filename}`);
  }
} finally {await browser.close();}
