import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import {randomBytes} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:net';

// Ejecutar desde la raíz del backend: nunca inicia las suites sobre datos existentes.
dotenv.config({quiet:true});
const host=process.env.DB_HOST||'127.0.0.1';
if(!['localhost','127.0.0.1','::1'].includes(host))throw new Error('Las pruebas de escritura requieren MySQL local.');
const name=`travelia_s03_${randomBytes(8).toString('hex')}`;
const original=process.env.DB_NAME||'travelia_bd';
if(name===original)throw new Error('La base de pruebas debe ser diferente a la base existente.');
const options={host,port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||''};
const environment={...process.env,DB_NAME:name,DATABASE_NAME:name,DATABASE_URL:'',DB_SKIP_CREATE:'false',TRAVELIA_READ_ONLY:'false',TRAVELIA_HTTP_ONLY:'false',TRAVELIA_PRISMA_BACKEND:'false',TRAVELIA_PRISMA_CUTOVER_APPROVED:'',TRAVELIA_TEST_DB_CONFIRMED:'true',NODE_ENV:'development',
  JWT_SECRET:randomBytes(40).toString('hex'),TRAVELIA_API_CONTACT_EMAIL:'',GEONAMES_USERNAME:'',SMTP_HOST:'127.0.0.1',SMTP_PORT:'4026',SMTP_SECURE:'false',SMTP_FROM:'TRAVELIA <noreply@example.test>',SMTP_USER:'',SMTP_PASS:'',SMTP_PASSWORD:'',SMTP_REQUIRE_TLS:'false'};
let admin,created=false;
async function availablePort(){
 const server=createServer();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const port=server.address().port;
 await new Promise(resolve=>server.close(resolve));
 return port;
}
async function checkServer(script){
 const port=await availablePort();
 const child=spawn('npm',['run',script],{env:{...environment,PORT:String(port)},shell:process.platform==='win32',stdio:'ignore'});
 try{
  let ready=false;
  for(let i=0;i<100;i++){
   if(child.exitCode!==null)break;
   try{if((await fetch(`http://127.0.0.1:${port}/api/health`)).ok){ready=true;break}}catch{}
   await new Promise(resolve=>setTimeout(resolve,250));
  }
  if(!ready)throw new Error(`${script} no inició sobre la base temporal.`);
  for(const module of ['auth','users','countries','cities','categories','attractions','experiences','dishes','weather','trips','itineraries','favorites','admin']){
   const response=await fetch(`http://127.0.0.1:${port}/api/test/${module}`);
   if(response.status!==200||(await response.json()).module!==module)throw new Error(`Ruta académica fallida: ${module}`);
  }
  if(!(await fetch(`http://127.0.0.1:${port}/api/countries`)).ok)throw new Error('Países no disponibles.');
  console.log(`${script}: salud, 13 módulos académicos y países aprobados.`);
 }finally{
  if(process.platform==='win32')spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore'});
  else child.kill('SIGTERM');
 }
}
try{
 admin=await mysql.createConnection(options);
 await admin.query(`CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
 created=true;
 console.log(`BD aislada local: ${name}; SMTP de prueba: 127.0.0.1:4026.`);
 await checkServer('dev');
 await checkServer('start');
 const test=spawn('npm',['test'],{env:environment,shell:process.platform==='win32',stdio:'inherit'});
 const code=await new Promise((resolve,reject)=>{test.once('exit',code=>resolve(code??1));test.once('error',reject)});
 if(code!==0)process.exitCode=code;
}finally{
 if(created){await admin.query(`DROP DATABASE \`${name}\``);console.log(`BD temporal ${name} eliminada; ${original} no se modificó.`);}
 if(admin)await admin.end();
}
