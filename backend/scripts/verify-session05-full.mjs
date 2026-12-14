// Contratos funcionales reales con Prisma contra BD desechable. Nunca la definitiva.
import 'dotenv/config';
import mysql from 'mysql2/promise';
import {randomBytes,createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {createServer} from 'node:net';
import {spawn} from 'node:child_process';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {SMTPServer} from 'smtp-server';
import path from 'node:path';
import {mkdir,access} from 'node:fs/promises';

if(!['ecoturismo_db','travelia_bd'].includes(process.env.DB_NAME||'travelia_bd'))throw new Error('La prueba solo admite configuración principal y elige un destino TEMPORAL.');
const db=`travelia_test_${randomBytes(5).toString('hex')}`;
const config={host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT||3306),
  user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||''};
const env={...process.env,DB_NAME:db,DATABASE_NAME:db,DB_SKIP_CREATE:'true',TRAVELIA_SEED_TEMPORARY:'true',
  TRAVELIA_PRISMA_BACKEND:'true',NODE_ENV:'development',SMTP_HOST:'127.0.0.1',SMTP_FROM:'pruebas@example.invalid',SMTP_USER:'',SMTP_PASS:''};
delete env.DATABASE_URL;
const cli=createRequire(import.meta.url).resolve('prisma/build/index.js');
const cwd=path.resolve(import.meta.dirname,'..');
async function run(args){
  const child=spawn(process.execPath,args,{cwd,env,stdio:['ignore','pipe','pipe'],windowsHide:true});
  const output=[];
  child.stdout.on('data',chunk=>output.push(chunk));child.stderr.on('data',chunk=>output.push(chunk));
  const code=await new Promise((resolve,reject)=>child.once('close',resolve).once('error',reject));
  if(code)throw new Error(`Proceso de prueba falló (código ${code}); ${output.join('').toString().slice(-700).replace(/mysql:\/\/[^\s]+/g,'[URL privada]')}`);
}
async function port(){const s=createServer();s.listen(0,'127.0.0.1');await new Promise(resolve=>s.once('listening',resolve));const p=s.address().port;await new Promise(resolve=>s.close(resolve));return p;}
async function send(base,method,url,body,token){
  const response=await fetch(base+url,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{})},body:body?JSON.stringify(body):undefined});
  return {status:response.status,body:response.status===204?null:await response.json()};
}
let admin,child,prisma,vite,browser,smtp;
const report={base:'temporal',registration:false,login:false,admin:false,notices:false,trips:false,owner:false,
  recovery:false,internationalSearch:false,prismaOnly:false,attractionsCrud:false,externalPersistence:false,
  restart:false,referentialIntegrity:false,frontendSmoke:false,frontendFlows:false,countryApi:false,catalogAdmin:false};
try {
  admin=await mysql.createConnection(config);
  await admin.query(`CREATE DATABASE \`${db}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await run([cli,'migrate','deploy']);
  await run(['prisma/seed.js']);
  process.env.DB_NAME=db;process.env.DATABASE_NAME=db;
  const module=await import('../src/config/prisma.js');prisma=module.prisma;
  const smtpPort=await port();env.SMTP_PORT=String(smtpPort);env.SMTP_SECURE='false';env.SMTP_REQUIRE_TLS='false';
  let delivered;
  const mail=new Promise(resolve=>delivered=resolve);
  smtp=new SMTPServer({authOptional:true,disabledCommands:['STARTTLS','AUTH'],onData(stream,session,callback){
    const chunks=[];stream.on('data',chunk=>chunks.push(chunk));stream.once('end',()=>{
      delivered(Buffer.concat(chunks).toString('utf8'));callback();
    });stream.once('error',callback);
  }});
  await new Promise((resolve,reject)=>smtp.listen(smtpPort,'127.0.0.1',error=>error?reject(error):resolve()));
  const adminPassword=randomBytes(24).toString('base64url'),email=`admin-${randomBytes(4).toString('hex')}@example.invalid`;
  await prisma.user.create({data:{firstName:'Administrador',lastName:'Temporal',email,
    passwordHash:await bcrypt.hash(adminPassword,10),role:'ADMINISTRADOR'}});
  const httpPort=await port(),vitePort=await port();env.PORT=String(httpPort);env.CLIENT_URL=`http://127.0.0.1:${vitePort}`;
  child=spawn(process.execPath,['src/server.js'],{cwd,env,stdio:['ignore','pipe','pipe'],windowsHide:true});
  const output=[];child.stdout.on('data',chunk=>output.push(chunk));child.stderr.on('data',chunk=>output.push(chunk));
  const base=`http://127.0.0.1:${httpPort}`;
  let ready=false;
  for(let i=0;i<100;i++){
    if(child.exitCode!=null)throw new Error(`Backend Prisma terminó: ${output.join('').toString().slice(-700)}`);
    try{if((await fetch(base+'/api/health')).ok){ready=true;break;}}catch{}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  if(!ready)throw new Error(`Backend Prisma no respondió: ${output.join('').toString().slice(-700)}`);
  const visitor=await send(base,'POST','/api/auth/register',{name:'Viajero Temporal',email:`viajero-${randomBytes(4).toString('hex')}@example.invalid`,password:'Prueba-Temporal-987!'});
  if(visitor.status!==201||!visitor.body?.user?.id)throw new Error(`Registro ${visitor.status}: ${JSON.stringify(visitor.body)}`);
  report.registration=true;
  const login=await send(base,'POST','/api/auth/login',{email:visitor.body.user.email,password:'Prueba-Temporal-987!'});
  if(login.status!==200||!login.body?.token)throw new Error(`Inicio de sesión ${login.status}`);
  report.login=true;
  const adminLogin=await send(base,'POST','/api/admin/login',{email,password:adminPassword});
  if(adminLogin.status!==200||!adminLogin.body?.token)throw new Error(`Acceso admin ${adminLogin.status}`);
  const publicAdmin=await send(base,'POST','/api/auth/login',{email,password:adminPassword});
  const claims=jwt.decode(publicAdmin.body?.token||'');
  if(publicAdmin.status!==200||publicAdmin.body.user.role!=='admin'||claims?.purpose!=='user'||
     claims?.id!==publicAdmin.body.user.id||'role' in claims||jwt.decode(adminLogin.body.token)!==null||
     (await send(base,'GET','/api/auth/me',null,publicAdmin.body.token)).body.user.role!=='admin'||
     (await send(base,'GET','/api/admin/stats',null,publicAdmin.body.token)).status!==401||
     (await send(base,'GET','/api/admin/me',null,adminLogin.body.token)).status!==200||
     (await send(base,'GET','/api/admin/me',null,login.body.token)).status!==401)
    throw new Error('Roles, JWT público y sesión administrativa no están aislados.');
  const directory=await send(base,'GET','/api/countries');
  if(directory.status!==200||directory.body.source!=='FIRST.org'||directory.body.countries.length!==249)
    throw new Error('Países no obtenidos de FIRST.org.');
  report.countryApi=true;
  if((await send(base,'POST','/api/admin/catalog/sync/countries')).status!==401||
     (await send(base,'GET','/api/admin/catalog/status',null,login.body.token)).status!==401)
    throw new Error('Catálogo administrativo sin protección.');
  const firstSync=await send(base,'POST','/api/admin/catalog/sync/countries',null,adminLogin.body.token);
  const secondSync=await send(base,'POST','/api/admin/catalog/sync/countries',null,adminLogin.body.token);
  if(firstSync.status!==200||firstSync.body.received!==249||secondSync.status!==200||secondSync.body.created!==0||
     (await prisma.country.count())!==249)throw new Error('Sincronización de países duplicó registros o no persistió.');
  const savedCountry=await prisma.country.findUniqueOrThrow({where:{isoCode:'PE'}});
  await prisma.country.update({where:{id:savedCountry.id},data:{name:'Perú edición temporal'}});
  const hidden=await send(base,'PATCH',`/api/admin/catalog/countries/${savedCountry.id}/active`,{active:false},adminLogin.body.token);
  if(hidden.status!==200|| (await prisma.country.findUnique({where:{id:savedCountry.id}})).active!==false)
    throw new Error('Visibilidad administrativa de país no persistió.');
  const hiddenDirectory=await send(base,'GET','/api/countries');
  if(hiddenDirectory.body?.countries?.some(item=>item.code==='PE')||
     (await send(base,'GET','/api/destinations')).body?.destinations?.some(item=>item.country_code==='PE'))
    throw new Error('El país oculto continúa visible en el catálogo público.');
  await send(base,'POST','/api/admin/catalog/sync/countries',null,adminLogin.body.token);
  const preserved=await prisma.country.findUnique({where:{id:savedCountry.id}});
  if(preserved.active!==false||preserved.name!=='Perú edición temporal')throw new Error('Sincronización sobrescribió edición administrativa.');
  await send(base,'PATCH',`/api/admin/catalog/countries/${savedCountry.id}/active`,{active:true},adminLogin.body.token);
  await prisma.country.update({where:{id:savedCountry.id},data:{name:savedCountry.name}});
  const firstCity=await send(base,'POST','/api/admin/catalog/sync/cities',{search:'Berlin',countryCode:'DE'},adminLogin.body.token);
  const secondCity=await send(base,'POST','/api/admin/catalog/sync/cities',{search:'Berlin',countryCode:'DE'},adminLogin.body.token);
  const syncedBerlin=await prisma.city.findFirst({where:{name:'Berlín',country:{isoCode:'DE'}}});
  if(firstCity.status!==200||firstCity.body.created!==1||secondCity.body.created!==0||!syncedBerlin||
     (await prisma.city.count({where:{countryId:syncedBerlin.countryId,name:syncedBerlin.name}}))!==1)
    throw new Error('Geocodificación no persistió Berlín en Alemania sin duplicados.');
  await send(base,'PATCH',`/api/admin/catalog/cities/${syncedBerlin.id}/active`,{active:false},adminLogin.body.token);
  const hiddenCity=await send(base,'POST','/api/admin/catalog/sync/cities',{search:'Berlin',countryCode:'DE'},adminLogin.body.token);
  if(hiddenCity.status!==200||hiddenCity.body.created!==0||hiddenCity.body.skippedHidden!==1||
     (await prisma.city.findUnique({where:{id:syncedBerlin.id}})).active!==false)
    throw new Error('Sincronización reactivó ciudad oculta.');
  await send(base,'PATCH',`/api/admin/catalog/cities/${syncedBerlin.id}/active`,{active:true},adminLogin.body.token);
  report.catalogAdmin=true;
  const forbidden=await send(base,'POST','/api/admin/login',{email:visitor.body.user.email,password:'Prueba-Temporal-987!'});
  const users=await send(base,'GET','/api/admin/users',null,adminLogin.body.token);
  if(forbidden.status!==403||users.status!==200||users.body.users.length!==2)throw new Error('Autorización administrativa falló.');
  report.admin=true;
  const notice=await send(base,'POST','/api/admin/notices',{title:'Aviso de prueba aislada',content:'Solo base de ensayo temporal.',is_active:true},adminLogin.body.token);
  const publicNotices=await send(base,'GET','/api/notices');
  if(notice.status!==201||publicNotices.status!==200||!publicNotices.body.notices?.length)throw new Error(`Avisos: ${notice.status}/${publicNotices.status}`);
  report.notices=true;
  const destinations=await send(base,'GET','/api/destinations');
  const cusco=destinations.body?.destinations?.find(item=>item.name==='Cusco'&&item.country==='Perú');
  if(destinations.status!==200||!cusco?.lat)throw new Error('Catálogo ciudad con coordenadas reales no disponible.');
  const trip=await send(base,'POST','/api/trips',{title:'Viaje aislado',startDate:'2027-01-01',endDate:'2027-01-02',mode:'walking',
    stops:[{destination_id:cusco.id,visit_date:'2027-01-01',notes:'Test'}]},login.body.token);
  if(trip.status!==201||trip.body?.trip?.stops?.length!==1)throw new Error(`Viaje ${trip.status}: ${JSON.stringify(trip.body)}`);
  report.trips=true;
  const other=await send(base,'POST','/api/auth/register',{name:'Otro Viajero',email:`otro-${randomBytes(4).toString('hex')}@example.invalid`,password:'Prueba-Temporal-987!'});
  if(other.status!==201||(await send(base,'GET',`/api/trips/${trip.body.trip.id}`,null,other.body.token)).status!==404)
    throw new Error('Propietario de viaje no protegido.');
  report.owner=true;
  const city=await prisma.city.findFirstOrThrow({where:{name:'Cusco'}});
  const category=await prisma.category.findFirstOrThrow({where:{name:'Historia'}});
  const attractionInput={cityId:city.id,categoryId:category.id,name:'Atractivo temporal de prueba',description:'Solo para comprobar persistencia.',location:'Cusco'};
  const denied=await send(base,'POST','/api/attractions',attractionInput,login.body.token);
  const created=await send(base,'POST','/api/attractions',attractionInput,adminLogin.body.token);
  if(denied.status!==401||created.status!==201||!created.body?.data?.id)throw new Error(`CRUD admin crear: ${denied.status}/${created.status}`);
  const attractionId=created.body.data.id;
  const shown=await send(base,'GET',`/api/attractions/${attractionId}`);
  const updated=await send(base,'PUT',`/api/attractions/${attractionId}`,{name:'Atractivo temporal editado'},adminLogin.body.token);
  if(shown.status!==200||updated.status!==200||updated.body?.data?.name!=='Atractivo temporal editado')throw new Error('CRUD leer/actualizar no persistió.');
  const removed=await send(base,'DELETE',`/api/attractions/${attractionId}`,null,adminLogin.body.token);
  if(removed.status!==200||(await send(base,'GET',`/api/attractions/${attractionId}`)).status!==404)throw new Error('CRUD eliminación lógica falló.');
  report.attractionsCrud=true;
  const {ensureExternalCity}=await import('../src/database.prisma.js');
  const fixture={countryCode:'PE',name:'Localidad temporal sin catálogo',region:'Región temporal',lat:-9.112233,lon:-73.443322,provider:'photon',placeType:'city'};
  const external=await ensureExternalCity(fixture);
  const again=await ensureExternalCity(fixture);
  if(!external?.id||external.id!==again?.id||(await send(base,'GET',`/api/destinations/${external.id}`)).status!==200)throw new Error('Destino externo no persistió o se duplicó.');
  const attractionFixture={...fixture,name:'Mirador temporal',placeType:'place',city:fixture.name,lat:-9.112234,lon:-73.443321,category:'Naturaleza'};
  const externalAttraction=await ensureExternalCity(attractionFixture);
  if(!externalAttraction?.id_atractivo||externalAttraction.id!== (await ensureExternalCity(attractionFixture))?.id)throw new Error('Atractivo externo no persistió o se duplicó.');
  report.externalPersistence=true;
  const forgot=await send(base,'POST','/api/auth/forgot-password',{email:visitor.body.user.email});
  if(forgot.status!==202)throw new Error(`Solicitud SMTP temporal: ${forgot.status}`);
  const message=await Promise.race([mail,new Promise((_,reject)=>setTimeout(()=>reject(new Error('SMTP local no entregó el enlace.')),8000))]);
  const token=message.replace(/=\r?\n/g,'').match(/#token(?:=3D|=)([a-f0-9]{64})/i)?.[1];
  const hash=token&&createHash('sha256').update(token).digest('hex');
  if(!hash||!await prisma.passwordResetToken.findUnique({where:{tokenHash:hash}}))throw new Error('El correo SMTP no corresponde al hash de token persistido.');
  const reset=await send(base,'POST','/api/auth/reset-password',{token,password:'Nueva-Prueba-987!'});
  const old=await send(base,'GET','/api/auth/me',null,login.body.token);
  const newLogin=await send(base,'POST','/api/auth/login',{email:visitor.body.user.email,password:'Nueva-Prueba-987!'});
  if(reset.status!==200||old.status!==401||newLogin.status!==200||
     (await send(base,'POST','/api/auth/reset-password',{token,password:'Otra-Prueba-987!'})).status!==400)throw new Error(`Restablecimiento/invalidez de sesión: ${reset.status}/${old.status}/${newLogin.status}`);
  report.recovery=true;
  const changed=await send(base,'PUT',`/api/trips/${trip.body.trip.id}`,{title:'Viaje aislado actualizado',startDate:'2027-01-01',endDate:'2027-01-02',mode:'walking',
    stops:[{destination_id:cusco.id,visit_date:'2027-01-01'}]},newLogin.body.token);
  const deleted=await send(base,'DELETE',`/api/trips/${trip.body.trip.id}`,null,newLogin.body.token);
  if(changed.status!==200||deleted.status!==204)throw new Error('Edición/eliminación de viaje falló.');
  const routeTrip=await send(base,'POST','/api/trips',{title:'Itinerario de dos paradas',startDate:'2027-01-01',endDate:'2027-01-02',mode:'walking',
    stops:[{destination_id:cusco.id,visit_date:'2027-01-01'},{destination_id:external.id,visit_date:'2027-01-02'}]},newLogin.body.token);
  if(routeTrip.status!==201||routeTrip.body.trip.stops.length!==2||routeTrip.body.trip.segments.length!==1)
    throw new Error(`Itinerario/tramo no persistió: ${routeTrip.status} ${JSON.stringify(routeTrip.body).slice(0,600)}`);
  const duplicate=await send(base,'POST',`/api/trips/${routeTrip.body.trip.id}/duplicate`,null,newLogin.body.token);
  if(duplicate.status!==201||duplicate.body?.trip?.segments.length!==1)throw new Error('Duplicación de itinerario falló.');
  const [fk]=await admin.query('SELECT COUNT(*) total FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=? AND REFERENCED_TABLE_NAME IS NOT NULL',[db]);
   if(fk[0].total!==23)throw new Error(`Integridad referencial: ${fk[0].total} FK en lugar de 23.`);
  report.referentialIntegrity=true;
  const stopped=new Promise(resolve=>child.once('close',resolve));child.kill('SIGTERM');await stopped;
  child=spawn(process.execPath,['src/server.js'],{cwd,env,stdio:['ignore','pipe','pipe'],windowsHide:true});
  child.stdout.on('data',chunk=>output.push(chunk));child.stderr.on('data',chunk=>output.push(chunk));
  let restarted=false;
  for(let i=0;i<100;i++){
    if(child.exitCode!=null)throw new Error(`Backend tras reinicio terminó: ${output.join('').toString().slice(-700)}`);
    try{if((await fetch(base+'/api/health')).ok){restarted=true;break;}}catch{}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  if(!restarted)throw new Error('Backend no volvió a iniciar.');
  const readAgain=await send(base,'GET',`/api/trips/${routeTrip.body.trip.id}`,null,newLogin.body.token);
  const savedAgain=await send(base,'GET',`/api/destinations/${externalAttraction.id}`);
  if(readAgain.status!==200||readAgain.body.trip.segments.length!==1||savedAgain.status!==200)throw new Error('Datos no persistieron tras reinicio de Node.');
  report.restart=true;
  const countryList=await send(base,'GET','/api/countries');
  if(countryList.status!==200||countryList.body.countries?.length<100)throw new Error('Directorio internacional se redujo al seed.');
  report.internationalSearch=true;
  const frontendDir=path.resolve(cwd,'../frontend');
  const viteCli=path.join(path.dirname(createRequire(path.join(frontendDir,'package.json')).resolve('vite/package.json')),'bin/vite.js');
  vite=spawn(process.execPath,[viteCli,'--host','127.0.0.1','--port',String(vitePort),'--strictPort'],{
    cwd:frontendDir,env:{...env,API_PROXY_TARGET:base},stdio:['ignore','pipe','pipe'],windowsHide:true});
  const viteOutput=[];vite.stdout.on('data',chunk=>viteOutput.push(chunk));vite.stderr.on('data',chunk=>viteOutput.push(chunk));
  const ui=`http://127.0.0.1:${vitePort}`;
  let viteReady=false;
  for(let i=0;i<100;i++){
    if(vite.exitCode!=null)throw new Error(`Vite terminó: ${viteOutput.join('').toString().slice(-600)}`);
    try{if((await fetch(ui)).ok){viteReady=true;break;}}catch{}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  if(!viteReady)throw new Error('Vite no arrancó en modo temporal.');
  const {chromium}=createRequire(path.resolve(cwd,'../package.json'))('@playwright/test');
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage();
  const authStatuses=[];page.on('response',response=>{if(response.url().endsWith('/api/auth/me'))authStatuses.push(response.status());});
  const must=async(locator,description)=>{await locator.first().waitFor({state:'visible',timeout:18000}).catch(()=>{throw new Error(`Playwright: ${description}`)});};
  await page.goto(ui,{waitUntil:'networkidle',timeout:25000});
  await must(page.getByRole('link',{name:'TRAVELIA, inicio'}),'inicio');
  const proxied=await page.evaluate(()=>fetch('/api/destinations').then(async response=>({ok:response.ok,body:await response.json()})));
  if(!proxied.ok||!proxied.body.destinations?.length)throw new Error('El navegador no pudo comunicarse con el backend Prisma a través de Vite.');
  await page.goto(`${ui}/explorar`);
  await must(page.getByRole('heading',{name:/Explora destinos sin fronteras/i}),'exploración');
  await page.getByLabel('Continente').selectOption({label:'Europa'});
  await must(page.getByRole('link',{name:/París/i}),'catálogo europeo');
  await page.getByRole('textbox',{name:/Buscar país, ciudad o lugar turístico/i}).fill('Berlin');
  await must(page.getByRole('link',{name:/Berl.n/i}),'ciudad internacional fuera del seed consultada desde UI');
  const berlin=await prisma.city.findFirst({where:{name:{in:['Berlin','Berlín']},country:{isoCode:'DE'}}});
  if(!berlin||berlin.provider==='catalog')throw new Error('Búsqueda internacional de Berlin no fue persistida por Prisma.');
  const allCountries=await page.evaluate(()=>fetch('/api/countries').then(response=>response.json()));
  if(allCountries.countries.length<100)throw new Error('El selector internacional fue limitado al seed.');
  await page.goto(`${ui}/mis-viajes`);
  await must(page.getByRole('link',{name:/Iniciar sesión/i}),'acceso de viajero');
  await page.goto(`${ui}/acceso`);
  await page.getByRole('button',{name:'Crear cuenta'}).click();
  const browserEmail=`navegador-${randomBytes(4).toString('hex')}@example.invalid`;
  await page.locator('#fullName').fill('Viaje desde Playwright');
  await page.locator('#email').fill(browserEmail);
  await page.locator('#password').fill('Temporal-Navegador-987!');
  await page.getByRole('button',{name:'Crear mi cuenta'}).click();
   await page.waitForURL('**/mis-viajes',{timeout:18000}).catch(async()=>{throw new Error(`Registro UI no avanzó: ${await page.locator('[role=alert]').allTextContents()}`)});
   if(!await page.evaluate(()=>Boolean(localStorage.getItem('eco_token'))))throw new Error('Registro UI no guardó sesión pública.');
   await page.goto(`${ui}/admin`);
   await page.waitForURL(`${ui}/admin/login`,{timeout:15000});
   if(await page.getByRole('heading',{name:'Panel de control'}).count())throw new Error('Viajero accedió al panel administrativo.');
   if(!await page.evaluate(()=>Boolean(localStorage.getItem('eco_token'))))throw new Error(`Visitar la ruta admin eliminó la sesión pública; /auth/me: ${authStatuses.join(',')||'sin respuesta'}, origen=${new URL(page.url()).origin}, keys=${await page.evaluate(()=>Object.keys(localStorage).join(','))}.`);
   await page.goto(`${ui}/planificar?add=${encodeURIComponent(cusco.id)}`);
   await page.locator('.topbar-actions .user-pill').waitFor({state:'visible',timeout:15000}).catch(async()=>{
     const status=await page.evaluate(()=>fetch('/api/auth/me',{headers:{Authorization:`Bearer ${localStorage.getItem('eco_token')||''}`}}).then(response=>response.status));
     throw new Error(`Sesión pública no rehidratada al visitar planificador; /auth/me=${status}, token presente=${await page.evaluate(()=>Boolean(localStorage.getItem('eco_token')))}`);
   });
  await must(page.locator('.stop-item').filter({hasText:'Cusco'}),'parada añadida desde el catálogo');
  await page.locator('#triptitle').fill('Viaje navegador de ensayo');
  const autocomplete=page.locator('#destination-search');
  await autocomplete.fill('Arequipa');
  await must(page.getByRole('option',{name:/Arequipa/i}),'sugerencia de destino');
  await page.getByRole('option',{name:/Arequipa/i}).first().click();
  await page.getByRole('button',{name:/Añadir/i}).click();
  await must(page.locator('.stop-item').filter({hasText:'Arequipa'}),'segunda parada');
  await page.getByRole('button',{name:/Guardar itinerario/i}).click();
   await page.waitForURL('**/mis-viajes?guardado=*',{timeout:25000}).catch(async()=>{throw new Error(`Guardar viaje UI no avanzó: ${await page.locator('[role=alert]').allTextContents()} / ${new URL(page.url()).pathname}`)});
  await must(page.getByRole('heading',{name:'Viaje navegador de ensayo'}),'viaje guardado en frontend');
  await page.getByRole('button',{name:/Duplicar/i}).first().click();
  await must(page.getByRole('heading',{name:/Copia de Viaje navegador de ensayo/i}),'viaje duplicado');
  await page.getByRole('button',{name:/Editar/i}).first().click();
  await page.waitForURL('**/planificar?edit=*',{timeout:15000});
  await must(page.locator('.stop-item').filter({hasText:'Arequipa'}),'itinerario rehidratado');
  await page.locator('#triptitle').fill('Viaje navegador editado');
  await page.getByRole('button',{name:/Actualizar viaje/i}).click();
  await page.waitForURL('**/mis-viajes?guardado=*',{timeout:25000});
  await must(page.getByRole('heading',{name:'Viaje navegador editado'}),'itinerario editado');
  page.once('dialog',dialog=>dialog.accept());
   await page.getByRole('button',{name:'Eliminar Viaje navegador editado'}).click();
   await must(page.getByRole('status').filter({hasText:'Itinerario eliminado.'}),'eliminación desde el frontend');
   await page.locator('.topbar-actions').getByRole('button',{name:'Cerrar sesión'}).click({timeout:15000}).catch(async()=>{throw new Error(`Salida del viajero no disponible en ${new URL(page.url()).pathname}; sesión visible=${await page.locator('.topbar-actions .user-pill').count()}`)});
   await page.goto(`${ui}/acceso?next=/planificar`);
   await page.locator('#email').fill(browserEmail);
   await page.locator('#password').fill('Temporal-Navegador-987!');
   await page.getByRole('button',{name:'Ingresar a mi cuenta'}).click();
   await page.waitForURL(`${ui}/planificar`,{timeout:15000});
   await page.goto(`${ui}/admin`);
   await page.waitForURL(`${ui}/admin/login`,{timeout:15000});
  const adminPage=await browser.newPage();
   await adminPage.goto(`${ui}/acceso`);
   await adminPage.locator('#email').fill(email);
   await adminPage.locator('#password').fill(adminPassword);
   await adminPage.getByRole('button',{name:'Ingresar a mi cuenta'}).click();
   await adminPage.waitForURL(`${ui}/admin`,{timeout:15000});
    await must(adminPage.getByRole('heading',{name:'Panel de control'}),'panel administrativo');
   await adminPage.getByRole('link',{name:'Visitar página pública'}).click();
   await adminPage.waitForURL(ui+'/',{timeout:15000});
   await must(adminPage.getByRole('link',{name:'Panel administrativo'}).first(),'enlace público al panel para ADMINISTRADOR');
   await adminPage.locator('.topbar-actions').getByRole('link',{name:'Panel administrativo'}).click();
   await adminPage.waitForURL(`${ui}/admin`,{timeout:15000});
   await must(adminPage.getByRole('heading',{name:'Panel de control'}),'retorno al panel desde la página pública');
   await adminPage.getByRole('button',{name:'Catálogo e integraciones'}).click();
    await must(adminPage.getByText('249 registros encontrados'),'países sincronizados en el panel');
   const evidence=path.resolve(cwd,'../evidencias/sesion05/48-panel-catalogo-api-instalacion-nueva-temporal.png');
   await mkdir(path.dirname(evidence),{recursive:true});
   const exists=await access(evidence).then(()=>true,()=>false);
    if(!exists)await adminPage.screenshot({path:evidence,fullPage:true});
   await adminPage.getByRole('searchbox',{name:'Buscar registros'}).fill('Perú');
   await must(adminPage.getByText('1 registros encontrados'),'búsqueda administrativa');
   await adminPage.getByRole('combobox',{name:'Región'}).selectOption('América del Sur');
   await must(adminPage.getByText('1 registros encontrados'),'filtro administrativo');
   const newEvidence=path.resolve(cwd,'../evidencias/sesion05/49-panel-filtros-catalogo-api-temporal.png');
   if(!await access(newEvidence).then(()=>true,()=>false))await adminPage.screenshot({path:newEvidence,fullPage:true});
   await adminPage.getByRole('combobox',{name:'Registros del catálogo'}).selectOption('cities');
   await adminPage.getByRole('textbox',{name:'País (ISO)'}).fill('PE');
   await must(adminPage.getByText(/registros encontrados/).first(),'ciudades por país');
   await adminPage.setViewportSize({width:390,height:844});
   if(!await adminPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))throw new Error('Panel administrativo desborda el ancho móvil.');
   const mobileEvidence=path.resolve(cwd,'../evidencias/sesion05/51-panel-catalogo-movil-temporal.png');
   if(!await access(mobileEvidence).then(()=>true,()=>false))await adminPage.screenshot({path:mobileEvidence,fullPage:true});
  await adminPage.getByRole('button',{name:'Usuarios',exact:true}).click();
  await must(adminPage.getByText(browserEmail),'usuarios desde el navegador');
  await adminPage.getByRole('button',{name:'Avisos',exact:true}).click();
  await must(adminPage.locator('#notice-title'),'formulario de avisos');
  await adminPage.locator('#notice-title').fill('Aviso temporal Playwright');
  await adminPage.locator('#notice-content').fill('Verificación del formulario administrativo sobre base temporal.');
   await adminPage.getByRole('button',{name:'Crear aviso'}).click();
   await must(adminPage.getByRole('heading',{name:'Aviso temporal Playwright'}),'aviso persistido desde UI');
   await adminPage.setViewportSize({width:1280,height:900});
   await adminPage.goto(ui);
   await adminPage.locator('.topbar-actions').getByRole('button',{name:'Cerrar sesión'}).click({timeout:15000}).catch(async()=>{throw new Error(`Salida del administrador no disponible en ${new URL(adminPage.url()).pathname}; sesión visible=${await adminPage.locator('.topbar-actions .user-pill').count()}`)});
   await adminPage.goto(`${ui}/admin`);
   await adminPage.waitForURL(`${ui}/admin/login`,{timeout:15000});
   await adminPage.locator('#admin-email').fill(email);
   await adminPage.locator('#admin-password').fill(adminPassword);
   await adminPage.getByRole('button',{name:'Ingresar al panel'}).click();
   await adminPage.waitForURL(`${ui}/admin`,{timeout:15000});
   await adminPage.getByRole('link',{name:'Visitar página pública'}).click();
   await adminPage.waitForURL(ui+'/',{timeout:15000});
   await must(adminPage.locator('.topbar-actions').getByRole('link',{name:'Panel administrativo'}),'volver al panel con sesión administrativa aislada');
   await adminPage.locator('.topbar-actions').getByRole('link',{name:'Panel administrativo'}).click();
   await adminPage.waitForURL(`${ui}/admin`,{timeout:15000});
  report.frontendFlows=true;
  await browser.close();browser=null;
  const viteStopped=new Promise(resolve=>vite.once('close',resolve));vite.kill('SIGTERM');await viteStopped;vite=null;
  report.frontendSmoke=true;
  const [tables]=await admin.query('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=?',[db]);
  if(tables.some(t=>['users','destinations','trips','trip_stops','site_notices'].includes(t.TABLE_NAME)))throw new Error('Creada tabla inglesa heredada en modo Prisma.');
  report.prismaOnly=true;
  console.log(JSON.stringify(report));
 } catch(error){console.error('Integración completa temporal NO aprobada:',error.name,error.message||'(sin mensaje)',
   String(error.stack||'').split('\n').slice(1,4).join(' | '));process.exitCode=1;}
finally{
  if(smtp)await new Promise(resolve=>smtp.close(resolve));
  if(browser)await browser.close();
  if(vite){const closed=new Promise(resolve=>vite.once('close',resolve));vite.kill('SIGTERM');await closed;}
  if(child){const closed=new Promise(resolve=>child.once('close',resolve));child.kill('SIGTERM');await closed;}
  if(prisma)await prisma.$disconnect();
  if(admin){await admin.query(`DROP DATABASE IF EXISTS \`${db}\``);await admin.end();console.log('Base temporal funcional eliminada; bases definitivas intactas.');}
}
