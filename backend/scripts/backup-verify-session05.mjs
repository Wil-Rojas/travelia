// Respaldo privado + restauración temporal de la base indicada; sin modificarla.
// Ejecutar desde backend/; el destino de los archivos es un directorio fuera de Git.
import 'dotenv/config';
import mysql from 'mysql2/promise';
import {spawn} from 'node:child_process';
import {randomBytes,createHash} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import {mkdtemp,writeFile,unlink,stat,readFile} from 'node:fs/promises';
import path from 'node:path';

const original=process.env.TRAVELIA_BACKUP_TARGET || process.env.DB_NAME || 'travelia_bd';
if (original !== 'travelia_bd' || process.env.DB_NAME !== 'travelia_bd') throw new Error('Respaldo bloqueado: solo travelia_bd con configuracion local concordante.');
if (process.env.DB_SSL_CA_PATH?.trim()) throw new Error('Este respaldo local no soporta CA externa: usar herramienta con TLS configurado.');
const root=process.env.TRAVELIA_PRIVATE_BACKUP_DIR || 'C:\\Users\\UsuarioRed\\AppData\\Local\\Temp\\opencode';
const folder=await mkdtemp(path.join(root,'travelia-private-backup-'));
const sql=path.join(folder,`${original}.sql`);
const secret=path.join(folder,'mysql-client.cnf');
const temporary=`travelia_temp_restore_${randomBytes(5).toString('hex')}`;
const executable=process.env.TRAVELIA_XAMPP_MYSQL_BIN || 'C:\\xampp\\mysql\\bin';
const base={host:process.env.DB_HOST || '127.0.0.1',port:Number(process.env.DB_PORT || 3306),
  user:process.env.DB_USER || 'root',password:process.env.DB_PASSWORD || ''};
function quote(value) {
  if (/[\r\n\0]/.test(value)) throw new Error('Credencial no compatible con archivo de opciones.');
  return `"${value.replaceAll('\\','\\\\').replaceAll('"','\\"')}\"`;
}
// La clave nunca figura en línea de comandos, logs, repositorio ni informe.
await writeFile(secret,`[client]\nhost=${quote(base.host)}\nport=${base.port}\nuser=${quote(base.user)}\npassword=${quote(base.password)}\ndefault-character-set=utf8mb4\n`,{mode:0o600});
let admin,created=false;
async function command(name,args,{input,output}={}) {
  const process=spawn(path.join(executable,name),[`--defaults-extra-file=${secret}`,...args],{stdio:['pipe','pipe','pipe'],windowsHide:true});
  const finished=new Promise((resolve,reject)=>process.once('close',resolve).once('error',reject));
  const errors=[];
  process.stderr.on('data',chunk=>errors.push(chunk));
  if (input) createReadStream(input).pipe(process.stdin);
  else process.stdin.end();
  if (output) {
    const stream=createWriteStream(output,{flags:'wx',mode:0o600});
    process.stdout.pipe(stream);
    await new Promise((resolve,reject)=>stream.once('finish',resolve).once('error',reject));
  } else process.stdout.resume();
  const code=await finished;
  if (code!==0) throw new Error(`${name} falló (código ${code}); revisar servicio MySQL y permisos. No se muestran argumentos ni stderr privados.`);
}
async function inventory(db) {
  const [tables]=await admin.query('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=? AND TABLE_TYPE=? ORDER BY TABLE_NAME',[db,'BASE TABLE']);
  const [views]=await admin.query('SELECT TABLE_NAME FROM information_schema.VIEWS WHERE TABLE_SCHEMA=? ORDER BY TABLE_NAME',[db]);
  const counts={};
  for(const {TABLE_NAME:name} of tables){
    const [[row]]=await admin.query(`SELECT COUNT(*) AS total FROM \`${db}\`.\`${name}\``);
    counts[name]=row.total;
  }
  const [[key]]=await admin.query('SELECT COUNT(*) AS total FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=? AND REFERENCED_TABLE_NAME IS NOT NULL',[db]);
  return {counts,views:views.map(row=>row.TABLE_NAME),foreignKeys:key.total};
}
try {
  admin=await mysql.createConnection({...base,database:original});
  const before=await inventory(original);
  await command('mysqldump.exe',['--single-transaction','--quick','--routines','--triggers','--events','--hex-blob','--default-character-set=utf8mb4','--skip-comments',original],{output:sql});
  if ((await stat(sql)).size<1024) throw new Error('Respaldo demasiado pequeño; no se intenta restaurar.');
  const [[exists]]=await admin.query('SELECT COUNT(*) AS total FROM information_schema.SCHEMATA WHERE SCHEMA_NAME=?',[temporary]);
  if (exists.total) throw new Error('Nombre de base temporal ya ocupado.');
  await admin.query(`CREATE DATABASE \`${temporary}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  created=true;
  await command('mysql.exe',['--default-character-set=utf8mb4',temporary],{input:sql});
  const after=await inventory(temporary);
   if(JSON.stringify(before)!==JSON.stringify(after)) throw new Error('La restauración no reproduce conteos o claves foráneas.');
   if(process.argv.includes('--rehearse-osm')){
     const migration=path.resolve('prisma/migrations/20261211180000_city_osm_references/migration.sql');
     const statements=await readFile(migration,'utf8');
     if(/(?:^|;)\s*(?:DROP|TRUNCATE|DELETE|UPDATE|RENAME)\b/im.test(statements.replace(/--[^\n]*/g,''))||
        (statements.match(/CREATE TABLE/g)||[]).length!==1||!statements.includes('REFERENCES `ciudades`(`id`)'))
       throw new Error('Migración OSM no aditiva; ensayo detenido.');
     await command('mysql.exe',['--default-character-set=utf8mb4',temporary],{input:migration});
     const tested=await inventory(temporary);
     if(tested.foreignKeys!==before.foreignKeys+1||tested.counts.referencias_osm_ciudad!==0||
        Object.entries(before.counts).some(([table,count])=>tested.counts[table]!==count))
       throw new Error('Migración OSM cambió datos preexistentes.');
     process.env.DB_NAME=temporary;process.env.DATABASE_NAME=temporary;
     if(process.env.DATABASE_URL){const url=new URL(process.env.DATABASE_URL);url.pathname=`/${temporary}`;process.env.DATABASE_URL=url.toString();}
     const {closePrisma}=await import('../src/config/prisma.js');
     const {saveOsmReference,listOsmReferences}=await import('../src/modules/tourism/osmReference.prisma.js');
     const [[city]]=await admin.query(`SELECT id FROM \`${temporary}\`.ciudades WHERE activo=1 ORDER BY id LIMIT 1`);
     const [[other]]=await admin.query(`SELECT id FROM \`${temporary}\`.ciudades WHERE activo=1 AND id<>? ORDER BY id LIMIT 1`,[city.id]);
     const verified={places:[{id:'way/123456789',sourceUrl:'https://www.openstreetmap.org/way/123456789'}],consultedAt:new Date().toISOString()};
     try{
       if((await saveOsmReference(city.id,'way/123456789',verified)).osmId!==123456789n||
          (await listOsmReferences(city.id))[0]?.osmId!=='way/123456789')throw new Error('Referencia OSM no recuperable.');
       try{await saveOsmReference(other.id,'way/123456789',verified);throw new Error('Se compartió referencia entre ciudades.');}
       catch(error){if(error.status!==409)throw error;}
       try{await saveOsmReference(city.id,'relation/123456789',verified);throw new Error('Se admitió tipo sin comprobar.');}
       catch(error){if(error.status!==422)throw error;}
       console.log(JSON.stringify({ensayo:'referencia OSM segregada en restauración temporal',clavesForaneas:tested.foreignKeys,
         conteosConservados:true,rechazoTipoNoVerificado:true,rechazoDuplicadoOtraCiudad:true}));
     }finally{await closePrisma();}
   }
  if(process.argv.includes('--rehearse-tourism')){
    const migration=path.resolve('prisma/migrations/20261211150000_city_geonames_identity/migration.sql');
    const statements=await readFile(migration,'utf8');
    if(/(?:^|;)\s*(?:DROP|TRUNCATE|DELETE|UPDATE|RENAME)\b/im.test(statements.replace(/--[^\n]*/g,''))||
       (statements.match(/CREATE TABLE/g)||[]).length!==1||
       !statements.includes('REFERENCES `ciudades`(`id`)'))throw new Error('Migración de identidad no aditiva; ensayo detenido.');
    await command('mysql.exe',['--default-character-set=utf8mb4',temporary],{input:migration});
    const tested=await inventory(temporary);
    if(tested.foreignKeys!==before.foreignKeys+1||tested.counts.identidades_geonames_ciudad!==0||
       Object.entries(before.counts).some(([table,count])=>tested.counts[table]!==count))
      throw new Error('Ensayo de identidad alteró tablas o referencias existentes.');
    const [[city]]=await admin.query(`SELECT c.id,p.codigo_iso AS iso FROM \`${temporary}\`.ciudades c JOIN \`${temporary}\`.paises p ON p.id=c.id_pais WHERE c.activo=1 AND p.activo=1 ORDER BY c.id LIMIT 1`);
    const [[other]]=await admin.query(`SELECT id FROM \`${temporary}\`.ciudades WHERE id<>? ORDER BY id LIMIT 1`,[city.id]);
    const sqlInsert=`INSERT INTO \`${temporary}\`.identidades_geonames_ciudad (id_ciudad,id_geonames,id_wikidata,latitud_geonames,longitud_geonames,url_geonames,fecha_consulta) VALUES (?,?,?,0,0,'https://www.geonames.org/1/',NOW(3))`;
    await admin.query(sqlInsert,[city.id,1,'Q1']);
    for(const values of [[other.id,1,'Q2'],[other.id,2,'Q1']]){
      try{await admin.query(sqlInsert,values);throw new Error('Se permitió duplicar ID externo.');}
      catch(error){if(error.code!=='ER_DUP_ENTRY')throw error;}
    }
    process.env.DB_NAME=temporary;process.env.DATABASE_NAME=temporary;
    if(process.env.DATABASE_URL){const url=new URL(process.env.DATABASE_URL);url.pathname=`/${temporary}`;process.env.DATABASE_URL=url.toString();}
    const {closePrisma}=await import('../src/config/prisma.js');
    const {persistCityIdentity,readCityIdentity}=await import('../src/modules/tourism/cityIdentity.prisma.js');
    try{
      const geo={id:1,countryCode:city.iso,lat:0,lon:0,sourceUrl:'https://www.geonames.org/1/'};
      await persistCityIdentity(city.id,geo,{qid:'Q1',verifiedBy:'GeoNames 1 / Wikidata P1566'},new Date().toISOString());
      if((await readCityIdentity(city.id))?.wikidataId!=='Q1')throw new Error('Persistencia de identidad incompleta.');
      try{await persistCityIdentity(city.id,geo,{qid:'Q2',verifiedBy:'GeoNames 1 / Wikidata P1566'},new Date().toISOString());
        throw new Error('Se permitió sustituir identidad sin revisión.');}
      catch(error){if(error.status!==409)throw error;}
      console.log(JSON.stringify({ensayo:'Prisma identidad bajo demanda',consistencia:true,rechazoSustitucion:true}));
    }finally{await closePrisma();}
    console.log(JSON.stringify({ensayo:'identidad GeoNames separada en restauración temporal',
      clavesForaneas:tested.foreignKeys,conteosConservados:true,idsExternosUnicos:true}));
  }
  if(process.argv.includes('--rehearse-persistent')){
     const migration=path.resolve('prisma/migrations/20261211120000_persistent_favorites_budgets/migration.sql');
     const statements=await readFile(migration,'utf8');
     if(/(?:^|;)\s*(?:DROP|TRUNCATE|DELETE|UPDATE|RENAME)\b/im.test(statements.replace(/--[^\n]*/g,''))||
        (statements.match(/CREATE TABLE/g)||[]).length!==3)
       throw new Error('Migración no aditiva; ensayo detenido.');
     await command('mysql.exe',['--default-character-set=utf8mb4',temporary],{input:migration});
     const rehearsed=await inventory(temporary);
     for(const [table,count] of Object.entries(before.counts))if(rehearsed.counts[table]!==count)
       throw new Error(`Recuento cambiado tras migración: ${table}`);
     if(rehearsed.foreignKeys!==before.foreignKeys+6||
        ['favoritos','presupuestos_viaje','gastos_viaje'].some(table=>rehearsed.counts[table]!==0))
       throw new Error('Tablas o claves nuevas no coinciden con migración aditiva.');
     const [[orphans]]=await admin.query(`SELECT COUNT(*) AS total FROM \`${temporary}\`.favoritos f LEFT JOIN \`${temporary}\`.usuarios u ON u.id=f.id_usuario WHERE u.id IS NULL`);
     if(orphans.total)throw new Error('Referencias huérfanas detectadas.');
     console.log(JSON.stringify({ensayo:'migración aditiva en restauración aislada',tablasNuevas:3,clavesForaneas:rehearsed.foreignKeys,conteosOriginalesConservados:true}));
     process.env.DB_NAME=temporary;process.env.DATABASE_NAME=temporary;
     if(process.env.DATABASE_URL){const url=new URL(process.env.DATABASE_URL);url.pathname=`/${temporary}`;process.env.DATABASE_URL=url.toString();}
     const {prisma,closePrisma}=await import('../src/config/prisma.js');
     const personal=await import('../src/modules/personal/personal.prisma.js');
     const marker=randomBytes(8).toString('hex');
     let owner,other;
     try{
       owner=await prisma.user.create({data:{firstName:'Ensayo',lastName:'Aislado',email:`ensayo-${marker}@example.invalid`,passwordHash:'sin acceso'}});
       other=await prisma.user.create({data:{firstName:'Otro',lastName:'Aislado',email:`otro-${marker}@example.invalid`,passwordHash:'sin acceso'}});
       const city=await prisma.city.findFirst({where:{active:true,country:{active:true}}});
       if(!city)throw new Error('Falta ciudad para ensayo de favoritos.');
       const fav=await personal.saveFavorite(owner.id,`c-${city.id}`);
       if((await personal.saveFavorite(owner.id,`c-${city.id}`)).id!==fav.id)throw new Error('Favorito duplicado.');
       if((await personal.listFavorites(other.id)).total!==0)throw new Error('Favoritos de otro propietario expuestos.');
       try{await personal.deleteFavorite(other.id,fav.id);throw new Error('Se permitió eliminar favorito ajeno.');}
       catch(error){if(error.status!==404)throw error;}
       const journey=await prisma.trip.create({data:{userId:owner.id,name:'Ensayo aislado'}});
       const fetchBefore=globalThis.fetch;
       globalThis.fetch=async url=>{
         if(String(url).endsWith('/currencies'))return new Response(JSON.stringify([{type:'currency',iso_code:'PEN',name:'Sol peruano'}]),{headers:{'Content-Type':'application/json'}});
         throw new Error('Ensayo sin solicitudes externas.');
       };
       try{
         await personal.saveBudget(owner.id,journey.id,{total:'100.00',currency:'PEN'});
         await personal.saveExpense(owner.id,journey.id,{amount:'12.50',currency:'PEN',description:'Gasto ingresado por usuario',category:'alimentacion',planned:false});
         if((await personal.getBudget(owner.id,journey.id)).budget.spent!=='12.50')throw new Error('Cálculo decimal incorrecto.');
         try{await personal.getBudget(other.id,journey.id);throw new Error('Presupuesto ajeno expuesto.');}
         catch(error){if(error.status!==404)throw error;}
       }finally{globalThis.fetch=fetchBefore;}
       console.log(JSON.stringify({ensayo:'Prisma en restauración aislada',favoritos:'único y privado',presupuesto:'decimal y privado',redExterna:false}));
     }finally{
       if(owner)await prisma.user.delete({where:{id:owner.id}});
       if(other)await prisma.user.delete({where:{id:other.id}});
       await closePrisma();
     }
  }
  const hash=createHash('sha256');
  for await (const chunk of createReadStream(sql))hash.update(chunk);
  const metadata={respaldo:sql,bytes:(await stat(sql)).size,sha256:hash.digest('hex'),
    tablas:Object.keys(before.counts).length,vistas:before.views,conteos:before.counts,clavesForaneas:before.foreignKeys,
    restauracionTemporal:'verificada',baseOriginal:original};
  await writeFile(path.join(folder,'verificacion.json'),JSON.stringify(metadata,null,2));
  console.log(JSON.stringify(metadata));
} catch(error) {
  console.error('Respaldo/restauración no verificados:',error.message);
  process.exitCode=1;
} finally {
  if(created && admin) {
    try {await admin.query(`DROP DATABASE \`${temporary}\``);console.log('Base temporal de restauración eliminada; respaldo privado conservado.');}
    catch {console.error('ATENCIÓN: eliminar manualmente la base temporal de restauración indicada en el script.');process.exitCode=1;}
  }
  if(admin)await admin.end();
  await unlink(secret);
}
