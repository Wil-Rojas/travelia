// Ensayo HTTP con reinicio de Node en BD desechable; nunca usa travelia_bd.
import 'dotenv/config';
import mysql from 'mysql2/promise';
import {randomBytes} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:net';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';

if(!['127.0.0.1','localhost','::1'].includes(process.env.DB_HOST||'127.0.0.1'))throw new Error('Solo MySQL local para ensayo.');
const name=`travelia_test_${randomBytes(7).toString('hex')}`;
const realCity=process.argv.includes('--real-city-identity');
const realOsm=process.argv.includes('--real-osm-reference');
if(realCity&&(!process.env.TRAVELIA_API_CONTACT_EMAIL||!process.env.GEONAMES_USERNAME))throw new Error('Contacto y cuenta GeoNames privados no configurados; no se ensaya en red.');
if(realOsm&&!process.env.TRAVELIA_API_CONTACT_EMAIL)throw new Error('Contacto para proveedor OSM no configurado.');
const env={...process.env,DB_NAME:name,DATABASE_NAME:name,DATABASE_URL:'',TRAVELIA_PRISMA_BACKEND:'true',
  TRAVELIA_PRISMA_CUTOVER_APPROVED:'',TRAVELIA_SEED_TEMPORARY:'true',TRAVELIA_READ_ONLY:'false',NODE_ENV:'development',
   JWT_SECRET:randomBytes(40).toString('hex'),TRAVELIA_API_CONTACT_EMAIL:realCity||realOsm?process.env.TRAVELIA_API_CONTACT_EMAIL:'',
  GEONAMES_USERNAME:realCity?process.env.GEONAMES_USERNAME:'',
  OPENWEATHER_API_KEY:'',OPENROUTESERVICE_API_KEY:''};
const admin=await mysql.createConnection({host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT||3306),
  user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||''});
let created=false,child,vite,browser;
let backendDiagnostic='';
async function stopProcess(processHandle){if(!processHandle)return;
 if(process.platform==='win32')spawnSync('taskkill',['/PID',String(processHandle.pid),'/T','/F'],{stdio:'ignore'});
 else processHandle.kill('SIGTERM');}
function cli(executable,args){const done=spawnSync(executable,args,{cwd:process.cwd(),env,shell:process.platform==='win32',encoding:'utf8',timeout:60_000});
 if(done.status!==0)throw new Error(`Ensayo ${args.join(' ')} falló (sin mostrar credenciales): ${done.stderr?.slice(0,300)||done.stdout?.slice(0,300)}`);}
async function stop(){await stopProcess(child);child=null;}
async function start(port){child=spawn('node',['src/server.js'],{cwd:process.cwd(),env:{...env,PORT:String(port)},stdio:realCity?['ignore','ignore','pipe']:'ignore'});
  if(realCity)child.stderr.on('data',chunk=>{const safe=String(chunk).match(/(?:Identidad ciudad: (?:proveedor|persistencia|lectura)|Error interno:) [\w-]{1,80}/g);
    if(safe)backendDiagnostic=safe.join(', ');});
 for(let i=0;i<80;i++){if(child.exitCode!==null)break;
  try{if((await fetch(`http://127.0.0.1:${port}/api/health`)).ok)return;}catch{}
  await new Promise(resolve=>setTimeout(resolve,250));}
 throw new Error('Backend Prisma no inició en la temporal.');}
try{
 await admin.query(`CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);created=true;
 cli('npx',['prisma','migrate','deploy']);cli('node',['prisma/seed.js']);
  const socket=createServer();await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve));
  const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
  let vitePort=null;
  if(realCity){const uiSocket=createServer();await new Promise(resolve=>uiSocket.listen(0,'127.0.0.1',resolve));
    vitePort=uiSocket.address().port;await new Promise(resolve=>uiSocket.close(resolve));
    env.CLIENT_URL=[process.env.CLIENT_URL||'http://localhost:5173,http://localhost:4173',`http://127.0.0.1:${vitePort}`].join(',');}
  await start(port);
 const base=`http://127.0.0.1:${port}/api`;
 const [[beforeSearch]]=await admin.query(`SELECT COUNT(*) AS total FROM \`${name}\`.ciudades`);
 const [[beforeAttractions]]=await admin.query(`SELECT COUNT(*) AS total FROM \`${name}\`.atractivos`);
 const search=await fetch(`${base}/destinations?search=Cusco`);
 if(!search.ok)throw new Error('Búsqueda de lectura no disponible.');
 await search.json();
 const [[afterSearch]]=await admin.query(`SELECT COUNT(*) AS total FROM \`${name}\`.ciudades`);
 const [[afterAttractions]]=await admin.query(`SELECT COUNT(*) AS total FROM \`${name}\`.atractivos`);
 if(beforeSearch.total!==afterSearch.total||beforeAttractions.total!==afterAttractions.total)
  throw new Error('GET /destinations escribió ciudades o atractivos.');
 async function api(path,{method='GET',token,body}={}){const response=await fetch(`${base}${path}`,{method,
  headers:{...(token?{Authorization:`Bearer ${token}`}:{}) ,...(body?{'Content-Type':'application/json'}:{})},
  ...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,data:response.headers.get('content-type')?.includes('application/json')?await response.json():await response.arrayBuffer()};}
 const email=randomBytes(6).toString('hex');
 const one=await api('/auth/register',{method:'POST',body:{name:'Prueba Uno',email:`uno-${email}@example.invalid`,password:'ClaveDeEnsayo#92837'}});
 const two=await api('/auth/register',{method:'POST',body:{name:'Prueba Dos',email:`dos-${email}@example.invalid`,password:'ClaveDeEnsayo#92837'}});
 if(one.status!==201||two.status!==201)throw new Error('No se pudo crear usuarios temporales.');
  const a=one.data.token,b=two.data.token;
  const suggested=await api('/recommendations?interest=cultura&countryCode=FR&days=2');
  if(suggested.status!==200||!suggested.data.items.some(item=>item.name==='Torre Eiffel'&&item.countryCode==='FR')||
     (await api('/recommendations?interest=precio')).status!==400)
    throw new Error('Sugerencias locales verificables no disponibles en catálogo Prisma temporal.');
 if((await api('/favorites')).status!==401||(await api('/trips/1/pdf')).status!==401)throw new Error('Acceso sin sesión.');
  if((await api('/tourism/identity/city/c-1')).data.identity!==null||
     (await api('/tourism/identity/city/c-1',{method:'POST'})).status!==401||
     !realCity&&(await api('/tourism/identity/city/c-1',{method:'POST',token:a})).status!==503)
   throw new Error('Control de acceso/proveedor de identidad externa incompleto.');
  const unavailableOsm=await api('/tourism/osm-references/c-1',{method:'POST',token:a,body:{osmId:'node/123'}});
  if((await api('/tourism/osm-references/c-1')).data.references.length!==0||
     (await api('/tourism/osm-references/c-1',{method:'POST',body:{osmId:'node/123'}})).status!==401||
     (await api('/tourism/osm-references/c-1',{method:'POST',token:a,body:{osmId:'fake'}})).status!==400||
     ![422,503].includes(unavailableOsm.status))
    throw new Error('Verificación de referencias OSM incompleta.');
   let verifiedCity=null;
   let verifiedOsm=null;
   if(realOsm){
     const cusco=await api('/destinations/c-1');
     if(cusco.status!==200||cusco.data.destination?.name!=='Cusco')throw new Error('La ciudad temporal c-1 no es Cusco.');
     const {lat,lon}=cusco.data.destination;
     const nearby=await api(`/tourism/pois?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);
     const point=nearby.data.places?.find(item=>/^(node|way|relation)\/[1-9]\d*$/.test(item.id));
     if(nearby.status!==200||!point)throw new Error(`Proveedor OSM no devolvió POI verificable: HTTP ${nearby.status}.`);
     const saved=await api('/tourism/osm-references/c-1',{method:'POST',token:a,body:{osmId:point.id}});
     if(saved.status!==200||saved.data.reference?.osmId!==point.id)throw new Error(`Guardado OSM real no confirmado: HTTP ${saved.status}.`);
     verifiedOsm=point.id;
     if(!(await api('/tourism/osm-references/c-1')).data.references.some(item=>item.osmId===point.id))
       throw new Error('Referencia OSM no recuperable por HTTP.');
     console.log(JSON.stringify({referenciaOsmReal:point.id,ciudad:'Cusco',base:'temporal',nombreYTags:'no almacenados'}));
   }
  if(realCity){
    const paris=await api('/destinations/c-7');
    if(paris.status!==200||paris.data.destination?.name!=='París'||paris.data.destination.country_code!=='FR')
      throw new Error('Semilla temporal sin París c-7; no se realizará ensayo de identidad.');
    const viteScript=path.join(path.dirname(createRequire(path.resolve('../package.json')).resolve('vite/package.json')),'bin/vite.js');
    vite=spawn(process.execPath,[viteScript,'--host','127.0.0.1','--port',String(vitePort),'--strictPort'],
      {cwd:path.resolve('../frontend'),env:{...env,API_PROXY_TARGET:`http://127.0.0.1:${port}`},stdio:'ignore'});
    const ui=`http://127.0.0.1:${vitePort}`;
    let ready=false;
    for(let i=0;i<80;i++){try{if((await fetch(ui)).ok){ready=true;break}}catch{}
      await new Promise(resolve=>setTimeout(resolve,250));}
    if(!ready)throw new Error('Vite no inició para el navegador aislado.');
    const {chromium}=await import('@playwright/test');
    browser=await chromium.launch({headless:true});
    const page=await browser.newPage({viewport:{width:1280,height:900}});
    await page.addInitScript(token=>localStorage.setItem('eco_token',token),a);
    await page.goto(`${ui}/destinos/c-7`);
    const article=page.getByRole('region',{name:'Artículo verificado de la ciudad'});
    await article.getByRole('button',{name:'Consultar Wikipedia y Commons'}).click();
    await article.getByRole('link',{name:'Wikidata Q90'}).waitFor({timeout:45000});
    await article.getByRole('button',{name:'Guardar identidad GeoNames/Wikidata verificada'}).click();
    await article.getByRole('status').filter({hasText:'Identidad GeoNames #2988507'}).waitFor({timeout:45000})
      .catch(async()=>{const identity=await api('/tourism/identity/city/c-7');throw new Error(`Guardado no completado: ${JSON.stringify(await article.locator('[role="alert"]').allTextContents())};
        GET identidad=${identity.status}/${identity.data.identity?.geonamesId??'null'}, diagnóstico=${backendDiagnostic||'sin señal'}.`)});
    const stored=await api('/tourism/identity/city/c-7');
    if(stored.status!==200||stored.data.identity?.geonamesId!==2988507||stored.data.identity.wikidataId!=='Q90')
      throw new Error('Navegador no persistió identidad GeoNames/Wikidata verificable.');
    verifiedCity={geonamesId:stored.data.identity.geonamesId,qid:stored.data.identity.wikidataId};
    const folder=path.resolve('../evidencias/integraciones');await mkdir(folder,{recursive:true});
    const screenshot=path.join(folder,`identidad-paris-aislada-real-${new Date().toISOString().replace(/[:.]/g,'-')}.png`);
    await page.screenshot({path:screenshot,fullPage:true});
    console.log(JSON.stringify({evidencia:screenshot,base:'temporal',proveedores:'respuestas reales; NO Postman Desktop'}));
  }
 const favorite=await api('/favorites',{method:'POST',token:a,body:{key:'c-1'}});
 if(favorite.status!==201)throw new Error(`Favorito: HTTP ${favorite.status}`);
 const country=await api('/favorites',{method:'POST',token:a,body:{key:'p-PE'}});
 if(country.status!==201||(await api('/favorites?category=pais',{token:a})).data.favorites[0]?.iso!=='PE')throw new Error('País favorito no recuperable.');
 const [[fr]]=await admin.query(`SELECT id FROM \`${name}\`.paises WHERE codigo_iso='FR'`);
 await admin.query(`INSERT INTO \`${name}\`.ciudades (id_pais,nombre,identificador_externo,proveedor,fecha_actualizacion) VALUES (?,?,?,?,NOW(3))`,
  [fr.id,'Ciudad de ensayo (solo temporal)','geo-prueba-temporal-1234567890','photon']);
 const external=await api('/favorites',{method:'POST',token:a,body:{key:'geo-prueba-temporal-1234567890'}});
 const externalStatus=await api('/favorites/status?key=geo-prueba-temporal-1234567890',{token:a});
 if(external.status!==201||externalStatus.data.favorite?.id!==external.data.id)
  throw new Error(`Referencia persistida externa no recuperable: alta ${external.status}, consulta ${externalStatus.status}.`);
 if((await api('/favorites/status?key=geo-prueba-temporal-1234567890',{token:b})).data.favorite!==null)throw new Error('Estado externo visible a otro usuario.');
 if((await api('/favorites',{method:'POST',token:a,body:{key:'c-1'}})).data.id!==favorite.data.id)throw new Error('Duplicado.');
 if((await api('/favorites',{token:b})).data.total!==0)throw new Error('Filtración de favoritos.');
 if((await api(`/favorites/${favorite.data.id}`,{method:'DELETE',token:b})).status!==404)throw new Error('Borrado cruzado.');
 const journey=await api('/trips',{method:'POST',token:a,body:{title:'Viaje de prueba',startDate:'2026-12-11',endDate:'2026-12-12',mode:'walking',
  stops:[{destination_id:'c-1',visit_date:'2026-12-11',duration_min:90,notes:'Nota propia'}]}});
 if(journey.status!==201)throw new Error(`Viaje: HTTP ${journey.status}`);
 const id=journey.data.trip.id;
 if((await api(`/trips/${id}/budget`,{method:'PUT',token:a,body:{currency:'PEN',total:'100.00'}})).status!==200)throw new Error('Presupuesto.');
 const expense=await api(`/trips/${id}/expenses`,{method:'POST',token:a,body:{category:'alimentacion',description:'Importe del usuario',
  amount:'12.50',currency:'PEN',planned:false}});
 if(expense.status!==201||expense.data.budget.spent!=='12.50')throw new Error('Gasto decimal.');
 let actualConversion=null;
 if(process.argv.includes('--real-frankfurter')){
  const converted=await api(`/trips/${id}/expenses`,{method:'POST',token:a,body:{category:'transporte',
    description:'Importe de ensayo del usuario (sin precio turístico)',amount:'1.00',currency:'USD',planned:true}});
  const stored=converted.data.budget?.expenses.find(item=>item.originalCurrency==='USD');
  if(converted.status!==201||!stored||Number(stored.rate)<=0||!/^\d{4}-\d{2}-\d{2}$/.test(stored.rateDate||''))
   throw new Error(`Conversión real de gasto no verificada: HTTP ${converted.status}.`);
  actualConversion={base:'USD',quote:'PEN',rate:stored.rate,date:stored.rateDate,planned:true};
 }
 if((await api(`/trips/${id}/budget`,{token:b})).status!==404)throw new Error('Presupuesto ajeno.');
 if((await api(`/trips/${id}/expenses/${expense.data.budget.expenses[0].id}`,{method:'DELETE',token:b})).status!==404)throw new Error('Borrado cruzado de gastos.');
 const expenseId=expense.data.budget.expenses[0].id;
 const revised=await api(`/trips/${id}/expenses/${expenseId}`,{method:'PUT',token:a,body:{category:'alimentacion',description:'Importe actualizado',
   amount:'12.50',currency:'PEN',planned:false}});
 if(revised.status!==200||!revised.data.budget.expenses.some(item=>item.id===expenseId&&item.description==='Importe actualizado'))throw new Error('Edición de gastos.');
 const pdf=await api(`/trips/${id}/pdf`,{token:a});
 if(pdf.status!==200||!Buffer.from(pdf.data).subarray(0,5).equals(Buffer.from('%PDF-')))throw new Error('PDF inválido.');
 if((await api(`/trips/${id}/pdf`,{token:b})).status!==404)throw new Error('PDF ajeno.');
 await stop();await start(port);
  if(verifiedCity){const persisted=await api('/tourism/identity/city/c-7');
   if(persisted.data.identity?.geonamesId!==verifiedCity.geonamesId||persisted.data.identity.wikidataId!==verifiedCity.qid)
     throw new Error('Identidad verificada no sobrevivió al reinicio Node.');}
  if(verifiedOsm&&!(await api('/tourism/osm-references/c-1')).data.references.some(item=>item.osmId===verifiedOsm))
    throw new Error('Referencia OSM no sobrevivió al reinicio Node.');
 const afterRestart=await api(`/trips/${id}/budget`,{token:a});
 if((await api('/favorites',{token:a})).data.total!==3||afterRestart.data.budget.spent!=='12.50'||
    actualConversion&&!afterRestart.data.budget.expenses.some(item=>item.originalCurrency==='USD'&&item.rate===actualConversion.rate&&item.rateDate===actualConversion.date))
  throw new Error('No persistió después de reiniciar Node.');
 console.log(JSON.stringify({database:'temporal eliminada',favoritos:'persisten, únicos y aislados',presupuestos:'persisten, decimales y privados',pdf:'válido y privado',reinicioNode:true,
   ...(actualConversion?{frankfurterReal:actualConversion}:{}),...(verifiedCity?{identidadReal:verifiedCity}:{})}));
}finally{if(browser)await browser.close();await stopProcess(vite);await stop();if(created)await admin.query(`DROP DATABASE \`${name}\``);await admin.end();}
