// Ejecución manual, SOLO después del cutover expresamente autorizado.
// Nunca acepta contraseñas desde argumentos, variables de entorno ni archivos.
import 'dotenv/config';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import {stdin,stdout} from 'node:process';
import {prisma,closePrisma} from '../src/config/prisma.js';

if(process.env.DB_NAME!=='travelia_bd'||process.env.TRAVELIA_ADMIN_BOOTSTRAP_CONFIRMED!=='true'||
   process.env.DB_HOST&&!['localhost','127.0.0.1'].includes(process.env.DB_HOST)||!stdin.isTTY||!stdout.isTTY)
  throw new Error('Requiere terminal local, esquema definitivo autorizado, DB_NAME=travelia_bd y confirmación explícita de bootstrap.');
function hidden(prompt){
 return new Promise((resolve,reject)=>{
  stdout.write(prompt);
  let value='';
  const previous=stdin.isRaw;
  stdin.setRawMode(true);stdin.resume();stdin.setEncoding('utf8');
  const done=(error)=>{stdin.removeListener('data',onData);stdin.setRawMode(Boolean(previous));stdin.pause();stdout.write('\n');error?reject(error):resolve(value);};
  function onData(key){
   if(key==='\u0003'||key==='\u0004')return done(new Error('Cancelado.'));
   if(key==='\r'||key==='\n')return done();
   if(key==='\u007f'||key==='\b'){value=value.slice(0,-1);return;}
   if(key.length===1&&key>=' '&&value.length<120)value+=key;
  }
  stdin.on('data',onData);
 });
}
const name='Administrador',surname='Travelia',email='admin@travelia.com';
let conn;
try{
  conn=await mysql.createConnection({host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT||3306),
    user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database:'travelia_bd'});
  const [[lock]]=await conn.query("SELECT GET_LOCK('travelia_primer_admin',0) AS acquired");
  if(lock.acquired!==1)throw new Error('Hay otro bootstrap administrativo en curso.');
  const [tables]=await conn.query('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=? AND TABLE_TYPE=?',['travelia_bd','BASE TABLE']);
  const names=new Set(tables.map(row=>row.TABLE_NAME));
  if(['users','trips','destinations','schema_migrations'].some(name=>names.has(name))||
     !['usuarios','paises','ciudades','categorias','atractivos','experiencias','platos_tipicos','climas','viajes','itinerarios'].every(name=>names.has(name)))
    throw new Error('El esquema definitivo no está listo; no se creará ninguna cuenta.');
   const current=await prisma.user.count({where:{role:'ADMINISTRADOR'}});
   if(current!==0)throw new Error('Ya existe un administrador; no se permite crear otro con este procedimiento.');
   if(await prisma.user.count({where:{email}}))throw new Error('El correo ya está registrado; no se creará otra cuenta.');
   stdout.write(`Primera cuenta: ${name} ${surname} (${email}), rol ADMINISTRADOR, activa.\n`);
  const password=await hidden('Contraseña (oculta, mínimo 12 caracteres y máximo 72 bytes): ');
  const confirmation=await hidden('Repite la contraseña (oculta): ');
  if(password!==confirmation||password.length<12||password.length>100||Buffer.byteLength(password)>72)
    throw new Error('Las contraseñas no coinciden o no cumplen la longitud requerida.');
  const hash=await bcrypt.hash(password,12);
   // El bloqueo MySQL se conserva durante el alta con Prisma; no admite dos bootstraps simultáneos.
   if(await prisma.user.count({where:{role:'ADMINISTRADOR'}}))throw new Error('Otro administrador fue creado durante esta operación.');
   await prisma.user.create({data:{firstName:name,lastName:surname,email,passwordHash:hash,role:'ADMINISTRADOR',active:true}});
   stdout.write('Primer administrador creado; la contraseña nunca se imprimió ni se guardó en scripts.\n');
 }catch(error){console.error('Bootstrap detenido:',error.code||error.message);process.exitCode=1;}
 finally{if(conn){await conn.query("SELECT RELEASE_LOCK('travelia_primer_admin')").catch(()=>{});await conn.end();}await closePrisma();}
