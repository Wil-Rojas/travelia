// Prueba de aceptación con escrituras acotadas en travelia_bd AUTORIZADA.
// Solo elimina sus cuentas/atractivo/viajes de prueba, nunca tablas o bases.
import 'dotenv/config';
import {randomBytes} from 'node:crypto';
import {createServer} from 'node:net';
import {spawn} from 'node:child_process';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {prisma,closePrisma} from '../src/config/prisma.js';

if(process.env.DB_NAME!=='travelia_bd'||process.env.TRAVELIA_PRISMA_BACKEND!=='true'||
   process.env.TRAVELIA_PRISMA_CUTOVER_APPROVED!=='travelia_bd'||process.env.DATABASE_NAME!=='travelia_bd')
  throw new Error('La aceptación definitiva solo admite configuración autorizada travelia_bd con Prisma.');
const session=`s05-${randomBytes(6).toString('hex')}`;
const adminEmail=`${session}-admin@example.invalid`,userEmail=`${session}-viajero@example.invalid`;
const adminPassword=randomBytes(28).toString('base64url'),userPassword=randomBytes(28).toString('base64url');
const env={...process.env,DB_SKIP_CREATE:'true',TRAVELIA_HTTP_ONLY:'false',PORT:'',NODE_ENV:'development'};
delete env.TRAVELIA_READ_ONLY;
let adminId,userId,attractionId,tripId,child,vite,browser;
const results={base:'travelia_bd',roles:false,registro:false,administracion:false,avisos:false,atractivosCrud:false,
  viajesItinerarios:false,reinicioNode:false,catalogoInternacional:false,integridad:false,frontendProxy:false};
async function port(){const s=createServer();s.listen(0,'127.0.0.1');await new Promise(resolve=>s.once('listening',resolve));const p=s.address().port;await new Promise(resolve=>s.close(resolve));return p;}
async function request(base,method,url,body,token){
 const response=await fetch(base+url,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{})},body:body?JSON.stringify(body):undefined});
 return {status:response.status,body:response.status===204?null:await response.json()};
}
async function start(portValue){
 env.PORT=String(portValue);
 const instance=spawn(process.execPath,['src/server.js'],{cwd:import.meta.dirname+'/..',env,stdio:['ignore','pipe','pipe'],windowsHide:true});
 const logs=[];instance.stdout.on('data',chunk=>logs.push(chunk));instance.stderr.on('data',chunk=>logs.push(chunk));
 for(let i=0;i<100;i++){
  if(instance.exitCode!==null)throw new Error('Node definitivo terminó: '+logs.join('').toString().slice(-500));
  try{if((await fetch(`http://127.0.0.1:${portValue}/api/health`)).ok)return instance;}catch{}
  await new Promise(resolve=>setTimeout(resolve,100));
 }
 throw new Error('Node no respondió en puerto local temporal.');
}
async function stop(instance){if(!instance)return;const done=new Promise(resolve=>instance.once('close',resolve));instance.kill('SIGTERM');await done;}
try{
 const tables=await prisma.$queryRaw`SELECT TABLE_NAME,TABLE_TYPE FROM information_schema.TABLES WHERE TABLE_SCHEMA='travelia_bd'`;
 const names=new Set(tables.filter(t=>t.TABLE_TYPE==='BASE TABLE').map(t=>t.TABLE_NAME));
  if(names.size!==19||['users','destinations','trips'].some(name=>names.has(name))||
  !['usuarios','paises','ciudades','categorias','atractivos','experiencias','platos_tipicos','climas','viajes','itinerarios','tokens_recuperacion','avisos_sitio','tramos_viaje','_prisma_migrations'].every(name=>names.has(name)))
  throw new Error('Preflight: esquema definitivo inesperado.');
 const [fks]=await prisma.$queryRaw`SELECT COUNT(*) AS total FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA='travelia_bd' AND REFERENCED_TABLE_NAME IS NOT NULL`;
  if(Number(fks.total)!==23)throw new Error('Preflight: claves foráneas diferentes de 23.');results.integridad=true;
 const admin=await prisma.user.create({data:{firstName:'Prueba',lastName:'Administración',email:adminEmail,
  passwordHash:await bcrypt.hash(adminPassword,10),role:'ADMINISTRADOR'}});adminId=admin.id;
 const p=await port(),vitePort=await port(),base=`http://127.0.0.1:${p}`;
 env.CLIENT_URL=`http://127.0.0.1:${vitePort}`;
 child=await start(p);
 const registered=await request(base,'POST','/api/auth/register',{name:'Prueba Definitiva',email:userEmail,password:userPassword});
 if(registered.status!==201||!registered.body?.user?.id)throw new Error('Registro de viajero en definitiva falló.');
 userId=Number(registered.body.user.id);results.registro=true;
 const login=await request(base,'POST','/api/auth/login',{email:userEmail,password:userPassword});
 const adminLogin=await request(base,'POST','/api/admin/login',{email:adminEmail,password:adminPassword});
 if(login.status!==200||adminLogin.status!==200||
   (await request(base,'POST','/api/admin/login',{email:userEmail,password:userPassword})).status!==403)
   throw new Error('Roles/login definitivo fallaron.');results.roles=true;
 const token=login.body.token,adminToken=adminLogin.body.token;
 const stats=await request(base,'GET','/api/admin/stats',null,adminToken);
 if(stats.status!==200||stats.body.users<2)throw new Error('Administración sin datos reales.');results.administracion=true;
 const notice=await request(base,'POST','/api/admin/notices',{title:`Aviso ${session}`,content:'Prueba autorizada en base definitiva.',is_active:true},adminToken);
 if(notice.status!==201||(await request(base,'GET','/api/notices')).body.notices?.every(item=>item.id!==notice.body.notice.id))
   throw new Error('Avisos definitivos fallaron.');results.avisos=true;
 const city=await prisma.city.findFirstOrThrow({where:{name:'Cusco'}}),category=await prisma.category.findFirstOrThrow({where:{name:'Historia'}});
 const input={cityId:city.id,categoryId:category.id,name:`Atractivo ${session}`,description:'Prueba de persistencia de la sesión 5.',location:'Cusco'};
 const denied=await request(base,'POST','/api/attractions',input,token);
 const created=await request(base,'POST','/api/attractions',input,adminToken);
 if(denied.status!==401||created.status!==201)throw new Error('Autorización CRUD no válida.');attractionId=created.body.data.id;
 const edited=await request(base,'PUT',`/api/attractions/${attractionId}`,{name:`Atractivo editado ${session}`},adminToken);
 if(edited.status!==200||(await request(base,'GET',`/api/attractions/${attractionId}`)).body.data.name!==`Atractivo editado ${session}`)
  throw new Error('PUT/GET por ID del atractivo fallaron.');results.atractivosCrud=true;
 const list=await request(base,'GET','/api/destinations');
 const cusco=list.body.destinations?.find(item=>item.name==='Cusco'&&item.country==='Perú');
 const arequipa=list.body.destinations?.find(item=>item.name==='Arequipa'&&item.country==='Perú');
 if(list.status!==200||!cusco||!arequipa)throw new Error('Catálogo inicial no disponible.');
 const startDate='2027-01-12',endDate='2027-01-13';
 const trip=await request(base,'POST','/api/trips',{title:`Viaje ${session}`,startDate,endDate,mode:'walking',stops:[
   {destination_id:cusco.id,visit_date:startDate},{destination_id:arequipa.id,visit_date:endDate}]},token);
 if(trip.status!==201||trip.body.trip.stops.length!==2||trip.body.trip.segments.length!==1)
   throw new Error('Viaje con itinerario/tramo falló.');tripId=trip.body.trip.id;results.viajesItinerarios=true;
 const world=await request(base,'GET','/api/countries');
 if(world.status!==200||world.body.countries.length<100)throw new Error('Directorio internacional limitado al seed.');
 results.catalogoInternacional=true;
 const originalPid=child.pid;await stop(child);child=null;child=await start(p);
 const again=await request(base,'GET',`/api/trips/${tripId}`,null,token);
 const attractionAgain=await request(base,'GET',`/api/attractions/${attractionId}`);
 if(child.pid===originalPid||again.status!==200||again.body.trip.segments.length!==1||attractionAgain.status!==200)
  throw new Error('Persistencia definitiva tras reiniciar Node falló.');results.reinicioNode=true;
 const patch=await request(base,'PUT',`/api/trips/${tripId}`,{title:`Viaje editado ${session}`,startDate,endDate,mode:'walking',
   stops:[{destination_id:cusco.id,visit_date:startDate}]},token);
 const deleted=await request(base,'DELETE',`/api/trips/${tripId}`,null,token);
 if(patch.status!==200||deleted.status!==204)throw new Error('PUT/DELETE definitivo de viaje falló.');tripId=null;
 const removed=await request(base,'DELETE',`/api/attractions/${attractionId}`,null,
   (await request(base,'POST','/api/admin/login',{email:adminEmail,password:adminPassword})).body.token);
 if(removed.status!==200||(await request(base,'GET',`/api/attractions/${attractionId}`)).status!==404)
   throw new Error('DELETE lógico de atractivo falló.');
 const root=path.resolve(import.meta.dirname,'../..'),frontendDir=path.join(root,'frontend');
 const vitePath=path.join(path.dirname(createRequire(path.join(frontendDir,'package.json')).resolve('vite/package.json')),'bin/vite.js');
 vite=spawn(process.execPath,[vitePath,'--host','127.0.0.1','--port',String(vitePort),'--strictPort'],{
   cwd:frontendDir,env:{...env,API_PROXY_TARGET:base},stdio:['ignore','pipe','pipe'],windowsHide:true});
 const ui=`http://127.0.0.1:${vitePort}`;
 for(let i=0;i<100;i++){try{if((await fetch(ui)).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,100));if(i===99)throw new Error('Vite no inició en la prueba definitiva.');}
 const {chromium}=createRequire(path.join(root,'package.json'))('@playwright/test');
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage();
 await page.goto(ui,{waitUntil:'networkidle'});
 await page.getByRole('link',{name:'TRAVELIA, inicio'}).first().waitFor();
 await page.goto(`${ui}/explorar`);
 await page.getByRole('heading',{name:/Explora destinos sin fronteras/i}).waitFor();
 await page.getByLabel('Continente').selectOption({label:'Europa'});
 await page.getByRole('link',{name:/París/i}).first().waitFor({timeout:18000});
 const proxy=await page.evaluate(()=>fetch('/api/countries').then(async response=>({ok:response.ok,body:await response.json()})));
 if(!proxy.ok||proxy.body.countries?.length<100)throw new Error('Frontend definitivo sin países mundiales.');
 results.frontendProxy=true;
 await page.goto(`${ui}/acceso`);
 await page.locator('#email').fill(userEmail);
 await page.locator('#password').fill(userPassword);
 await page.getByRole('button',{name:'Ingresar a mi cuenta'}).click();
 await page.waitForURL('**/mis-viajes',{timeout:15000});
 await page.goto(`${ui}/planificar?add=${encodeURIComponent(cusco.id)}`);
 await page.locator('.stop-item').filter({hasText:'Cusco'}).waitFor({timeout:18000});
 await page.locator('#triptitle').fill('Itinerario de navegador definitivo');
 await page.getByRole('button',{name:/Guardar itinerario/i}).click();
 await page.waitForURL('**/mis-viajes?guardado=*',{timeout:20000});
 await page.getByRole('heading',{name:'Itinerario de navegador definitivo'}).waitFor();
 const adminPage=await browser.newPage();
 await adminPage.goto(`${ui}/admin/login`);
 await adminPage.locator('#admin-email').fill(adminEmail);
 await adminPage.locator('#admin-password').fill(adminPassword);
 await adminPage.getByRole('button',{name:'Ingresar al panel'}).click();
 await adminPage.waitForURL(`${ui}/admin`,{timeout:15000});
 await adminPage.getByRole('heading',{name:'Panel de control'}).waitFor();
 results.frontendFlows=true;
 console.log(JSON.stringify(results));
}catch(error){console.error('Aceptación definitiva incompleta:',error.message);process.exitCode=1;}
finally{
 if(browser)await browser.close();
 if(vite)await stop(vite);
 await stop(child);
 if(tripId&&userId)await prisma.trip.deleteMany({where:{id:Number(tripId),userId}}).catch(()=>{});
 if(attractionId)await prisma.attraction.deleteMany({where:{id:attractionId}}).catch(()=>{});
 if(userId)await prisma.user.deleteMany({where:{id:userId}}).catch(()=>{});
 if(adminId)await prisma.user.deleteMany({where:{id:adminId}}).catch(()=>{});
 await prisma.siteNotice.deleteMany({where:{title:`Aviso ${session}`}}).catch(()=>{});
 await closePrisma();
 console.log('Cuentas/atractivo/aviso/viaje de prueba retirados; travelia_bd conservada.');
}
