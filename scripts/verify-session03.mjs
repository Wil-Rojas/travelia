import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import {randomBytes} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:net';

// Nunca ejecutar suites de escritura sin crear una base local distinta.
dotenv.config({path:'backend/.env',quiet:true});
const host=process.env.DB_HOST||'127.0.0.1';
if(!['localhost','127.0.0.1','::1'].includes(host))throw new Error('Esta verificación de escritura requiere MySQL local (XAMPP).');
const currentName=process.env.DB_NAME||'ecoturismo_db';
const name=`travelia_s03_${randomBytes(8).toString('hex')}`;
if(name===currentName||!/^travelia_s03_[a-f0-9]{16}$/.test(name))throw new Error('Identificador de pruebas no seguro.');

const run=(command,args,env)=>new Promise(resolve=>{
 const child=spawn(command,args,{env,shell:process.platform==='win32',stdio:'inherit'});
 child.on('error',error=>{console.error('No se pudo iniciar una fase de verificación:',error.message);resolve(1)});
 child.on('exit',code=>resolve(code??1));
});

async function checkNodemon(env){
 const listener=createServer();
 await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const child=spawn('npm',['run','dev','-w','backend'],{env:{...env,PORT:String(port)},shell:process.platform==='win32',stdio:'ignore'});
 try{
  let ready=false;
  for(let attempt=0;attempt<100;attempt++){
   if(child.exitCode!==null)break;
   try{const response=await fetch(`http://127.0.0.1:${port}/api/health`);if(response.ok){ready=true;break}}catch{}
   await new Promise(resolve=>setTimeout(resolve,250));
  }
  if(!ready)throw new Error('Nodemon no inició la API sobre la base temporal.');
  for(const module of ['auth','users','countries','cities','categories','attractions','experiences','dishes','weather','trips','itineraries','favorites','admin']){
   const response=await fetch(`http://127.0.0.1:${port}/api/test/${module}`);
   if(response.status!==200||(await response.json()).module!==module)throw new Error(`Diagnóstico HTTP falló: ${module}`);
  }
  if(!(await fetch(`http://127.0.0.1:${port}/api/countries`)).ok)throw new Error('Ruta de negocio no disponible en Nodemon.');
  console.log('Nodemon: salud, 13 rutas académicas y países HTTP 200 (BD temporal).');
  return 0;
 }catch(error){console.error(error.message);return 1}
 finally{
  if(process.platform==='win32')spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore'});
  else child.kill('SIGTERM');
 }
}

let admin,created=false;
const results=[];
try {
 admin=await mysql.createConnection({host,port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||''});
 await admin.query(`CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
 created=true;
  const env={...process.env,DB_NAME:name,DATABASE_NAME:name,DATABASE_URL:'',DB_SKIP_CREATE:'false',TRAVELIA_READ_ONLY:'false',TRAVELIA_HTTP_ONLY:'false',TRAVELIA_PRISMA_BACKEND:'false',TRAVELIA_PRISMA_CUTOVER_APPROVED:'',TRAVELIA_TEST_DB_CONFIRMED:'true',NODE_ENV:'development',
   JWT_SECRET:randomBytes(40).toString('hex'),TRAVELIA_API_CONTACT_EMAIL:'',GEONAMES_USERNAME:'',SMTP_HOST:'127.0.0.1',SMTP_PORT:'4026',SMTP_SECURE:'false',SMTP_FROM:'TRAVELIA <noreply@example.test>',SMTP_USER:'',SMTP_PASS:'',SMTP_PASSWORD:'',SMTP_REQUIRE_TLS:'false'};
 console.log(`Base local aislada: ${name}. El SMTP de pruebas solo escucha en 127.0.0.1; no se envían correos externos.`);
 results.push(['Nodemon HTTP completo',await checkNodemon(env)]);
  const phases=[
   ['Pruebas backend','npm',['run','test','-w','backend']],
   ['Playwright funcional','npx',['playwright','test','--config','playwright.config.js']],
   ['Capturas académicas','npx',['playwright','test','--config','playwright.evidence.config.js']]
  ];
  // Permite regresión E2E sin reescribir capturas académicas históricas.
  for(const [label,cmd,args] of process.argv.includes('--e2e-only')?phases.slice(1,2):phases) {
  console.log(`\n=== ${label} ===`);
  const code=await run(cmd,args,env);
  results.push([label,code]);
  console.log(`${label}: ${code===0?'APROBADO':`FALLÓ (salida ${code})`}`);
 }
} finally {
 if(created&&/^travelia_s03_[a-f0-9]{16}$/.test(name)){
  // Solo se retira esta base recién creada por el script, nunca una BD preexistente.
  await admin.query(`DROP DATABASE \`${name}\``);
  console.log(`Base temporal ${name} eliminada. La base ${currentName} no se modificó.`);
 }
 if(admin)await admin.end();
}
if(results.some(([,code])=>code!==0))process.exitCode=1;
