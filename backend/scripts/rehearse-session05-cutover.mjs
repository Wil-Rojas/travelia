// ENSAYO de corte y rollback con respaldo privado, EXCLUSIVAMENTE sobre base
// temporal propia. No hay opción para escribir en ecoturismo_db.
import 'dotenv/config';
import mysql from 'mysql2/promise';
import {randomBytes,createHash} from 'node:crypto';
import {readFile,writeFile,unlink} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import path from 'node:path';

const sql=process.env.TRAVELIA_PRIVATE_BACKUP_SQL;
if(process.env.DB_NAME!=='ecoturismo_db'||!sql||!path.isAbsolute(sql)||
   path.resolve(sql).toLowerCase().startsWith(path.resolve(import.meta.dirname,'../..').toLowerCase()+path.sep))
  throw new Error('Ensayo requiere DB_NAME=ecoturismo_db y TRAVELIA_PRIVATE_BACKUP_SQL absoluto fuera del repositorio.');
const metadata=JSON.parse(await readFile(path.join(path.dirname(sql),'verificacion.json'),'utf8'));
const bytes=await readFile(sql);
if(metadata.baseOriginal!=='ecoturismo_db'||metadata.restauracionTemporal!=='verificada'||
  metadata.sha256!==createHash('sha256').update(bytes).digest('hex')||Object.keys(metadata.conteos).length!==9||metadata.clavesForaneas!==8)
  throw new Error('Respaldo SQL privado no coincide con la verificación restaurada.');
const legacy=['destinations','password_resets','password_reset_tokens','schema_migrations','site_notices','trips','trip_segments','trip_stops','users'];
const target=['atractivos','avisos_sitio','categorias','ciudades','climas','experiencias','itinerarios','paises','platos_tipicos','tokens_recuperacion','tramos_viaje','usuarios','viajes'];
const views=['destinos','paradas_viaje','tramos_viaje','usuarios','viajes'];
if(legacy.some(name=>!Object.hasOwn(metadata.conteos,name)))throw new Error('Inventario del respaldo diferente al previsto.');
const db=`travelia_test_${randomBytes(5).toString('hex')}`;
const options={host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT||3306),
  user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||''};
const env={...process.env,DB_NAME:db,DATABASE_NAME:db,TRAVELIA_SEED_TEMPORARY:'true',DB_SKIP_CREATE:'true',NODE_ENV:'development'};
delete env.DATABASE_URL;
const cli=createRequire(import.meta.url).resolve('prisma/build/index.js');
const cwd=path.resolve(import.meta.dirname,'..');
const xampp=process.env.TRAVELIA_XAMPP_MYSQL_BIN||'C:\\xampp\\mysql\\bin';
const cnf=path.join(path.dirname(sql),`mysql-rehearsal-${randomBytes(6).toString('hex')}.cnf`);
const escape=value=>`"${String(value).replaceAll('\\','\\\\').replaceAll('"','\\"')}"`;
if([options.host,options.user,options.password].some(value=>/[\r\n\0]/.test(value)))throw new Error('Credenciales no compatibles con opciones privadas.');
let conn,created=false;
function steps(name){return readFile(path.join(cwd,'prisma/reconstruction',name),'utf8').then(text=>
  text.split(/\r?\n/).filter(line=>/^DROP (TABLE|VIEW) /.test(line)).map(line=>line.trim()));}
async function run(command,args,{input}={}){
  const child=spawn(command,args,{cwd,env,stdio:['pipe','pipe','pipe'],windowsHide:true});
  const error=[],output=[];child.stderr.on('data',chunk=>error.push(chunk));child.stdout.on('data',chunk=>output.push(chunk));
  if(input)child.stdin.end(input);else child.stdin.end();
  const code=await new Promise((resolve,reject)=>child.once('close',resolve).once('error',reject));
  if(code)throw new Error(`Falló ${path.basename(command)} (código ${code}); ${input?'no se muestran stderr ni SQL privados':(output.join('')+error.join('')).toString().slice(-1400)}`);
}
async function restore(){await run(path.join(xampp,'mysql.exe'),[`--defaults-extra-file=${cnf}`,'--default-character-set=utf8mb4',db],{input:bytes});}
async function inventory(){
 const [rows]=await conn.query('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=? AND TABLE_TYPE=? ORDER BY TABLE_NAME',[db,'BASE TABLE']);
 const counts={};for(const row of rows){const [[n]]=await conn.query(`SELECT COUNT(*) AS total FROM \`${row.TABLE_NAME}\``);counts[row.TABLE_NAME]=n.total;}
 const [[fk]]=await conn.query('SELECT COUNT(*) total FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=? AND REFERENCED_TABLE_NAME IS NOT NULL',[db]);
 return {counts,fk:fk.total};
}
try{
  await writeFile(cnf,`[client]\nhost=${escape(options.host)}\nport=${options.port}\nuser=${escape(options.user)}\npassword=${escape(options.password)}\n`,{flag:'wx',mode:0o600});
  conn=await mysql.createConnection(options);
  await conn.query(`CREATE DATABASE \`${db}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);created=true;
  await conn.changeUser({database:db});
  await restore();
  const initial=await inventory();
  if(initial.fk!==8||JSON.stringify(initial.counts)!==JSON.stringify(metadata.conteos))throw new Error('Datos de restauración no coinciden con el respaldo.');
  const [existingViews]=await conn.query("SELECT TABLE_NAME FROM information_schema.VIEWS WHERE TABLE_SCHEMA=? ORDER BY TABLE_NAME",[db]);
  if(JSON.stringify(existingViews.map(row=>row.TABLE_NAME))!==JSON.stringify(views))throw new Error('Inventario de vistas heredadas inesperado.');
  const drop=await steps('01_reemplazo_heredado.sql');
  if(drop.length!==14||JSON.stringify(drop.slice(0,5).map(item=>item.match(/^DROP VIEW `([^`]+)`;$/)?.[1]).sort())!==JSON.stringify([...views].sort())||
     new Set(drop.slice(5).map(item=>item.match(/^DROP TABLE `([^`]+)`;$/)?.[1])).size!==9||
     drop.slice(5).some(item=>!legacy.includes(item.match(/^DROP TABLE `([^`]+)`;$/)?.[1])))throw new Error('SQL de corte no contiene exactamente cinco vistas y nueve tablas heredadas.');
  for(const statement of drop)await conn.query(statement);
  const emptied=await inventory();
  if(Object.keys(emptied.counts).length)throw new Error(`Tras DROP aún hay tablas: ${Object.keys(emptied.counts).join(', ')}`);
  const [allObjects]=await conn.query('SELECT TABLE_NAME,TABLE_TYPE FROM information_schema.TABLES WHERE TABLE_SCHEMA=?',[db]);
  if(allObjects.length)throw new Error(`Objetos remanentes tras DROP: ${JSON.stringify(allObjects)}`);
  await run(process.execPath,[cli,'migrate','deploy']);
  await run(process.execPath,['prisma/seed.js']);
  const migrated=await inventory();
  if(migrated.fk!==15||JSON.stringify(Object.keys(migrated.counts).filter(name=>name!=='_prisma_migrations'))!==JSON.stringify([...target].sort())||
     migrated.counts.paises!==8||migrated.counts.ciudades!==11||migrated.counts.categorias!==5||migrated.counts.atractivos!==8)
    throw new Error('Migración/seed no produjo 13 tablas, 15 FK y cantidades esperadas.');
  const undo=await steps('02_recuperacion.sql');
  if(undo.length!==14||!undo.at(-1)?.includes('_prisma_migrations'))throw new Error('SQL de recuperación incompleto.');
  for(const statement of undo)await conn.query(statement);
  await restore();
  const recovered=await inventory();
  if(recovered.fk!==initial.fk||JSON.stringify(recovered.counts)!==JSON.stringify(initial.counts))throw new Error('Reversión no recuperó los conteos originales.');
  const [restoredViews]=await conn.query('SELECT TABLE_NAME FROM information_schema.VIEWS WHERE TABLE_SCHEMA=? ORDER BY TABLE_NAME',[db]);
  if(JSON.stringify(restoredViews.map(row=>row.TABLE_NAME))!==JSON.stringify(views))throw new Error('Reversión no recuperó las cinco vistas.');
  for(const statement of drop.slice(0,2))await conn.query(statement);
  await restore();
  const [viewRollback]=await conn.query('SELECT TABLE_NAME FROM information_schema.VIEWS WHERE TABLE_SCHEMA=? ORDER BY TABLE_NAME',[db]);
  if(JSON.stringify(viewRollback.map(row=>row.TABLE_NAME))!==JSON.stringify(views))throw new Error('Recuperación de vistas parcialmente eliminadas falló.');
  // Simula un corte interrumpido ANTES de Prisma, tras eliminar solo parte del
  // esquema antiguo: el dump debe poder restaurar tablas/vistas restantes.
  for(const statement of drop.slice(0,8))await conn.query(statement);
  await restore();
  const partialRecovery=await inventory();
  const [partialViews]=await conn.query('SELECT TABLE_NAME FROM information_schema.VIEWS WHERE TABLE_SCHEMA=? ORDER BY TABLE_NAME',[db]);
  if(partialRecovery.fk!==8||JSON.stringify(partialRecovery.counts)!==JSON.stringify(initial.counts)||
    JSON.stringify(partialViews.map(row=>row.TABLE_NAME))!==JSON.stringify(views))throw new Error('Recuperación de un DROP interrumpido falló.');
  console.log(JSON.stringify({ensayo:'temporal',esquemaMigrado:{tablasDominio:13,fk:migrated.fk,paises:8,ciudades:11,categorias:5,atractivos:8},
    recuperacion:{tablas:9,vistas:5,fk:recovered.fk,conteosIdenticos:true,corteInterrumpido:true,vistasInterrumpidas:true},sha256:metadata.sha256}));
}catch(error){
  if(conn&&created){const state=await inventory().catch(()=>null);console.error('Tablas temporales al fallar:',Object.keys(state?.counts||{}).join(','));
    if(state?.counts._prisma_migrations){const [rows]=await conn.query('SELECT migration_name,LEFT(logs,900) AS logs FROM _prisma_migrations').catch(()=>[[]]);console.error('Diagnóstico de migración temporal:',JSON.stringify(rows));}}
  console.error('Ensayo de corte NO aprobado:',error.message);process.exitCode=1;
}
finally{
  if(created&&conn){await conn.query(`DROP DATABASE \`${db}\``);console.log('Base temporal del ensayo eliminada; ecoturismo_db intacta.');}
  if(conn)await conn.end();
  await unlink(cnf).catch(()=>{});
}
