// Taller interactivo exclusivo para Postman Desktop: nunca usa travelia_bd.
import 'dotenv/config';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import {randomBytes} from 'node:crypto';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline/promises';
import {stdin,stdout} from 'node:process';

if(!stdin.isTTY||!stdout.isTTY||!['localhost','127.0.0.1','::1'].includes(process.env.DB_HOST||'127.0.0.1')||
  process.env.DB_NAME!=='travelia_bd')throw new Error('Requiere terminal interactiva y configuración principal local; se creará una base temporal distinta.');
const name=`travelia_test_${randomBytes(6).toString('hex')}`;
const env={...process.env,DB_NAME:name,DATABASE_NAME:name,DATABASE_URL:'',TRAVELIA_PRISMA_BACKEND:'true',
  TRAVELIA_PRISMA_CUTOVER_APPROVED:'',TRAVELIA_SEED_TEMPORARY:'true',DB_SKIP_CREATE:'true',NODE_ENV:'development'};
const cli=createRequire(import.meta.url).resolve('prisma/build/index.js');
const cwd=fileURLToPath(new URL('..',import.meta.url));
let connection,server,created=false,interfaceInput,interrupted=false;
process.on('SIGINT',()=>{interrupted=true;interfaceInput?.close();});
async function hidden(){
  stdout.write('Elige una contraseña SOLO para el administrador temporal (oculta, 12–72 caracteres): ');
  let value='';const raw=stdin.isRaw;
  stdin.setRawMode(true);stdin.resume();stdin.setEncoding('utf8');
  await new Promise((resolve,reject)=>{
    const onData=key=>{
      if(key==='\r'||key==='\n')return done();
      if(key==='\u0003')return done(new Error('Cancelado.'));
      if(key==='\u007f'||key==='\b'){value=value.slice(0,-1);return;}
      if(key.length===1&&key>=' '&&value.length<100)value+=key;
    };
    const done=error=>{stdin.off('data',onData);stdin.setRawMode(Boolean(raw));stdin.pause();stdout.write('\n');error?reject(error):resolve();};
    stdin.on('data',onData);
  });
  if(value.length<12||Buffer.byteLength(value)>72)throw new Error('Contraseña temporal fuera de rango.');
  return value;
}
function run(args){return new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,args,{cwd,env,stdio:'ignore',windowsHide:true});
  child.once('close',code=>code===0?resolve():reject(new Error('Migración o semilla temporal falló.')));
  child.once('error',reject);
});}
async function freePort(){
  const socket=createServer();await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve));
  const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));return port;
}
async function stop(){if(!server||server.exitCode!==null)return;
  const exited=new Promise(resolve=>server.once('close',resolve));server.kill('SIGTERM');await exited;server=null;}
async function start(port){
  server=spawn(process.execPath,['src/server.js'],{cwd,env:{...env,PORT:String(port)},stdio:'ignore',windowsHide:true});
  for(let i=0;i<70;i++){
    if(server.exitCode!==null)break;
    try{if((await fetch(`http://127.0.0.1:${port}/api/health`)).ok)return;}catch{}
    await new Promise(resolve=>setTimeout(resolve,150));
  }
  throw new Error('Servidor temporal no inició.');
}
try{
  connection=await mysql.createConnection({host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT||3306),
    user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||''});
  await connection.query(`CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);created=true;
  await run([cli,'migrate','deploy']);await run(['prisma/seed.js']);
  if(interrupted)throw new Error('Cancelado antes de iniciar Postman.');
  const password=await hidden();
  process.env.DB_NAME=name;process.env.DATABASE_NAME=name;delete process.env.DATABASE_URL;
  const {prisma,closePrisma}=await import('../src/config/prisma.js');
  const email=`postman-${randomBytes(4).toString('hex')}@example.invalid`;
  try{
    const [city,category]=await Promise.all([prisma.city.findFirstOrThrow({where:{name:'Cusco',country:{isoCode:'PE'}}}),
      prisma.category.findUniqueOrThrow({where:{name:'Historia'}})]);
    await prisma.user.create({data:{firstName:'Administrador',lastName:'Temporal',email,passwordHash:await bcrypt.hash(password,12),role:'ADMINISTRADOR'}});
    const port=await freePort();await start(port);
    stdout.write(`Base TEMPORAL: ${name}\nbaseUrl: http://127.0.0.1:${port}\nadminEmail: ${email}\ncityId: ${city.id}\ncategoryId: ${category.id}\n`);
    stdout.write('Escribe r + Enter para REINICIAR Node conservando esta base; q + Enter para cerrar y borrar SOLO esta base.\n');
    interfaceInput=createInterface({input:stdin,output:stdout});
    try{for await(const line of interfaceInput){if(line.trim().toLowerCase()==='q'||interrupted)break;
      if(line.trim().toLowerCase()==='r'){await stop();await start(port);stdout.write('Servidor reiniciado sobre la MISMA base temporal.\n');}
      else stdout.write('Opciones: r (reiniciar), q (finalizar).\n');
    }}finally{interfaceInput.close();interfaceInput=null;}
  }finally{await stop();await closePrisma();}
}finally{
  if(server)await stop();
  if(created){await connection.query(`DROP DATABASE \`${name}\``);stdout.write(`Base temporal ${name} eliminada; travelia_bd intacta.\n`);}
  if(connection)await connection.end();
}
