// Ensayo únicamente en una base nueva y temporal. NUNCA usa ecoturismo_db para DDL.
import 'dotenv/config';
import mysql from 'mysql2/promise';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import path from 'node:path';
import {writeFile} from 'node:fs/promises';
import {createServer} from 'node:net';
import {createRequire} from 'node:module';

const database=`travelia_test_${randomBytes(5).toString('hex')}`;
const config={host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT||3306),
  user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||''};
const env={...process.env,DB_NAME:database,DATABASE_NAME:database,DB_SKIP_CREATE:'true',TRAVELIA_SEED_TEMPORARY:'true'};
const prismaCli=createRequire(import.meta.url).resolve('prisma/build/index.js');
const logs=[];
delete env.DATABASE_URL; // Config Prisma deriva el destino exclusivamente de DB_* para este ensayo.
let conn,created=false;
async function run(label,command,args){
  console.log(`Ejecutando ${label} en ${database}`);
  logs.push(`Ejecutando ${label} en ${database}\n`);
  const child=spawn(process.execPath,command==='prisma'?[prismaCli,...args]:args,
    {cwd:path.resolve(import.meta.dirname,'..'),env,stdio:['ignore','pipe','pipe'],windowsHide:true});
  for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{
    const text=chunk.toString();logs.push(text);process.stdout.write(text);
  });
  const code=await new Promise((resolve,reject)=>child.once('close',resolve).once('error',reject));
  if(code!==0)throw new Error(`${label} falló (código ${code}).`);
}
async function temporaryPort(){
  const server=createServer();server.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  const port=server.address().port;
  await new Promise(resolve=>server.close(resolve));return port;
}
async function boot(port){
  const child=spawn(process.execPath,['src/server.js'],{cwd:path.resolve(import.meta.dirname,'..'),
    env:{...env,PORT:String(port),TRAVELIA_HTTP_ONLY:'true',TRAVELIA_SESSION05:'true',NODE_ENV:'development'},
    stdio:['ignore','pipe','pipe'],windowsHide:true});
  child.stdout.resume();child.stderr.resume();
  const base=`http://127.0.0.1:${port}`;
  for(let attempt=0;attempt<80;attempt++){
    if(child.exitCode!==null)throw new Error('Servidor de prueba terminó antes de responder.');
    try {const response=await fetch(base+'/api/health');if(response.ok)return {child,base};}
    catch {await new Promise(resolve=>setTimeout(resolve,100));}
  }
  child.kill('SIGTERM');throw new Error('Servidor temporal no respondió.');
}
async function stop(child){
  const closed=new Promise(resolve=>child.once('close',resolve));
  if(!child.kill('SIGTERM'))throw new Error('No se pudo solicitar el cierre de Node.');
  await closed;
  if(child.exitCode===null && child.signalCode===null)throw new Error('No se verificó la terminación del proceso.');
}
async function request(base,method,route,data,status){
  const response=await fetch(base+route,{method,headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});
  const body=await response.json();
  if(response.status!==status)throw new Error(`HTTP ${method} ${route}: esperado ${status}, recibido ${response.status}.`);
  return body;
}
try {
  if(!['ecoturismo_db','travelia_bd'].includes(process.env.DB_NAME||'travelia_bd')) throw new Error('Ejecutar este ensayo desde la configuración principal, no desde otra temporal.');
  conn=await mysql.createConnection(config);
  await conn.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  created=true;
  await run('prisma validate','prisma',['validate']);
  await run('prisma migrate dev --name init_travelia_schema','prisma',['migrate','dev','--name','init_travelia_schema']);
  await run('prisma generate','prisma',['generate']);
  await run('prisma migrate status','prisma',['migrate','status']);
  await run('semilla idempotente (dos ejecuciones)','node',['prisma/seed.js']);
  await run('semilla idempotente (segunda ejecución)','node',['prisma/seed.js']);
  const [tables]=await conn.query(`SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=? AND TABLE_NAME IN
    ('usuarios','paises','ciudades','categorias','atractivos','experiencias','platos_tipicos','climas','viajes','itinerarios')`,[database]);
  const [[foreignKeys]]=await conn.query('SELECT COUNT(*) AS total FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=? AND REFERENCED_TABLE_NAME IS NOT NULL',[database]);
  const [[countries]]=await conn.query(`SELECT COUNT(*) AS total FROM \`${database}\`.paises`);
  const [[cities]]=await conn.query(`SELECT COUNT(*) AS total FROM \`${database}\`.ciudades`);
  const [[categories]]=await conn.query(`SELECT COUNT(*) AS total FROM \`${database}\`.categorias`);
  const [[attractions]]=await conn.query(`SELECT COUNT(*) AS total FROM \`${database}\`.atractivos`);
  const result={base:database,tablasPrincipales:tables.map(row=>row.TABLE_NAME).sort(),clavesForaneas:foreignKeys.total,
    semilla:{paises:countries.total,ciudades:cities.total,categorias:categories.total,atractivos:attractions.total}};
  console.log(JSON.stringify(result));
  logs.push(JSON.stringify(result)+'\n');
   if(tables.length!==13||foreignKeys.total!==15||countries.total!==8||cities.total!==11||categories.total!==5||attractions.total!==8)
    throw new Error('Resultados del ensayo no coinciden con la estructura/semilla esperadas.');
  await run('servicios Prisma y restricciones reales','node',['scripts/check-session05-services.mjs']);
  const [[city]]=await conn.query(`SELECT c.id FROM \`${database}\`.ciudades c JOIN \`${database}\`.paises p ON p.id=c.id_pais WHERE c.nombre='Cusco' AND p.codigo_iso='PE' LIMIT 1`);
  const [[category]]=await conn.query(`SELECT id FROM \`${database}\`.categorias WHERE nombre='Historia' LIMIT 1`);
  const port=await temporaryPort();
  const payload={cityId:city.id,categoryId:category.id,name:'Qenqo - ensayo temporal',description:'Registro de prueba en MariaDB.',location:'Cusco, Perú'};
  let first=await boot(port),second;
  try {
    const listed=await request(first.base,'GET','/api/attractions',undefined,200);
    if(listed.data.length!==8 || !listed.data[0].city || !listed.data[0].category)throw new Error('GET no devolvió las relaciones ciudad/categoría.');
    const created=await request(first.base,'POST','/api/attractions',payload,201);
    const testId=created.data.id;
    await request(first.base,'GET',`/api/attractions/${testId}`,undefined,200);
    const updated=await request(first.base,'PUT',`/api/attractions/${testId}`,{description:'Actualizado realmente.'},200);
    if(updated.data.description!=='Actualizado realmente.')throw new Error('PUT no persistió descripción.');
    const removed=await request(first.base,'DELETE',`/api/attractions/${testId}`,undefined,200);
    if(removed.data.active!==false)throw new Error('DELETE no desactivó la fila.');
    await request(first.base,'GET',`/api/attractions/${testId}`,undefined,404);
    const [[inactive]]=await conn.query(`SELECT activo AS active FROM \`${database}\`.atractivos WHERE id=?`,[testId]);
    if(Number(inactive.active)!==0)throw new Error('La fila desactivada no existe físicamente.');
    await request(first.base,'POST','/api/attractions',{...payload,cityId:999999},400);
    await request(first.base,'POST','/api/attractions',{...payload,name:''},400);
    const persistence=await request(first.base,'POST','/api/attractions',{...payload,name:'Persistencia temporal exclusiva'},201);
    const persistenceId=persistence.data.id;
    const [[dbBefore]]=await conn.query(`SELECT nombre,fecha_creacion FROM \`${database}\`.atractivos WHERE id=?`,[persistenceId]);
    if(!dbBefore)throw new Error('POST no escribió el registro de persistencia en MariaDB.');
    logs.push(`POST /api/attractions HTTP 201; id=${persistenceId}; SELECT MariaDB: fila existente ANTES del reinicio.\n`);
    const oldPid=first.child.pid;
    await stop(first.child);first=null;
    console.log(`Servidor Node detenido: PID ${oldPid}; fila SQL id ${persistenceId} conservada.`);
    logs.push(`Servidor Node detenido: PID ${oldPid}; fila SQL id ${persistenceId} conservada.\n`);
    second=await boot(port);
    if(second.child.pid===oldPid)throw new Error('No cambió el PID de Node tras reiniciar.');
    logs.push(`Servidor Node iniciado: PID ${second.child.pid}; PID anterior ${oldPid} ya terminó.\n`);
    const recovered=await request(second.base,'GET',`/api/attractions/${persistenceId}`,undefined,200);
    const [[dbAfter]]=await conn.query(`SELECT nombre,fecha_creacion FROM \`${database}\`.atractivos WHERE id=?`,[persistenceId]);
    if(recovered.data.id!==persistenceId||dbAfter.nombre!==dbBefore.nombre||+dbAfter.fecha_creacion!==+dbBefore.fecha_creacion)
      throw new Error('El mismo registro no persistió tras el reinicio.');
    logs.push(`GET /api/attractions/${persistenceId} HTTP 200; SELECT MariaDB: nombre y fecha_creacion sin cambios; seed no se ejecutó al arrancar.\n`);
    const evidence={base:database,method:'Node fetch HTTP real + SELECT MariaDB (NO Postman)',
      crud:{list:200,create:201,show:200,update:200,softDelete:200,hiddenAfterDelete:404,invalidReference:400,invalidData:400},
      persistence:{id:persistenceId,previousPid:oldPid,previousStopped:true,newPid:second.child.pid,newPidDifferent:true,
        getAfterRestart:200,sameRow:true,createdAtUnchanged:true,seedNotRunAtStartup:true},
      schema:{tables:tables.length,foreignKeys:foreignKeys.total,seed:result.semilla}};
    console.log(JSON.stringify(evidence));
    logs.push(JSON.stringify(evidence)+'\n');
    const suffix=process.env.TRAVELIA_PRISMA_FULL_TEST==='true'?'-adaptacion':'';
    await writeFile(path.resolve(import.meta.dirname,`../../evidencias/sesion05/pruebas${suffix}-temporales.json`),JSON.stringify(evidence,null,2));
    await writeFile(path.resolve(import.meta.dirname,`../../evidencias/sesion05/ejecucion${suffix}-temporal.log`),logs.join(''));
  } finally {
    if(first)await stop(first.child);
    if(second)await stop(second.child);
  }
} catch(error) {
  console.error('Ensayo temporal incompleto:',error.message);
  process.exitCode=1;
} finally {
  if(created && conn){
    try {await conn.query(`DROP DATABASE \`${database}\``);console.log('Base de ensayo temporal eliminada.');}
    catch {console.error('ATENCIÓN: base temporal de ensayo no eliminada.');process.exitCode=1;}
  }
  if(conn)await conn.end();
}
