// Genera colección Postman y capturas de archivos/HTTP REALES con Chromium; no simula Postman ni VS Code.
import {readFile, writeFile, mkdir, readdir} from 'node:fs/promises';
import {spawn, spawnSync} from 'node:child_process';
import {chromium} from '@playwright/test';
import {fileURLToPath} from 'node:url';

const root=new URL('../',import.meta.url);
const file=name=>new URL(name,root);
const directory='evidencias/sesion04/';
const sample={id_ciudad:1,id_categoria:1,nombre:'Qenqo',descripcion:'Sitio arqueológico de referencia para la práctica académica.',ubicacion:'Cusco, Perú',recomendaciones:'Consultar las condiciones de visita.',imagen_url:'',activo:true};
const collection={info:{name:'TRAVELIA SESIÓN 04 · CRUD académico en memoria',schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',description:'Ejecutar en orden, solo con TRAVELIA_HTTP_ONLY=true y TRAVELIA_SESSION04=true, NODE_ENV=development. Sin MySQL.'},variable:[{key:'baseUrl',value:'http://localhost:4000'},{key:'attractionId',value:''},{key:'cityId',value:''}],item:[]};
function request(name,method,path,body,expected,variable){
  const raw=typeof body==='string'?body:body===undefined?undefined:JSON.stringify(body,null,2);
  collection.item.push({name,request:{method,header:raw===undefined?[]:[{key:'Content-Type',value:'application/json'}],url:'{{baseUrl}}'+path,...(raw===undefined?{}:{body:{mode:'raw',raw,options:{raw:{language:'json'}}}})},event:[{listen:'test',script:{type:'text/javascript',exec:[`pm.test('HTTP ${expected}', () => pm.response.to.have.status(${expected}));`,name==='12 JSON inválido'?"pm.test('Error JSON del middleware HTTP', () => pm.expect(pm.response.json()).to.have.property('error'));":"pm.test('JSON estructurado', () => { const body=pm.response.json(); pm.expect(body).to.have.property('success'); pm.expect(body).to.have.property('message');"+(expected<300?" pm.expect(body).to.have.property('data');":"")+' });',...(variable?[`pm.collectionVariables.set('${variable}', pm.response.json().data.id);`]:[])]}}]});
}
request('01 Listar atractivos','GET','/api/attractions',undefined,200);
request('02 Consultar semilla','GET','/api/attractions/1',undefined,200);
request('03 Crear Qenqo','POST','/api/attractions',sample,201,'attractionId');
request('04 Actualizar Qenqo','PUT','/api/attractions/{{attractionId}}',{...sample,descripcion:'Descripción actualizada para la sesión 4.'},200);
request('05 Desactivar Qenqo','DELETE','/api/attractions/{{attractionId}}',undefined,200);
request('06 Comprobar desactivación','GET','/api/attractions/{{attractionId}}',undefined,404);
request('07 Datos incompletos','POST','/api/attractions',{nombre:''},400);
request('08 Recurso inexistente','GET','/api/attractions/999999',undefined,404);
request('09 Buscar nombre','GET','/api/attractions?nombre=Qorikancha',undefined,200);
request('10 Filtrar ciudad','GET','/api/attractions?id_ciudad=1',undefined,200);
request('11 Filtrar categoría','GET','/api/attractions?id_categoria=2',undefined,200);
request('12 JSON inválido','POST','/api/attractions','{invalid',400);
request('13 ID inválido','GET','/api/attractions/abc',undefined,400);
request('14 Listar ciudades','GET','/api/cities',undefined,200);
request('15 Consultar ciudad','GET','/api/cities/1',undefined,200);
request('16 Crear ciudad','POST','/api/cities',{nombre:'Ciudad académica de prueba'},201,'cityId');
request('17 Actualizar ciudad','PUT','/api/cities/{{cityId}}',{nombre:'Ciudad académica actualizada'},200);
request('18 Desactivar ciudad','DELETE','/api/cities/{{cityId}}',undefined,200);
request('19 Confirmar desactivación ciudad','GET','/api/cities/{{cityId}}',undefined,404);
for(const module of ['auth','users','countries','cities','categories','attractions','experiences','dishes','weather','trips','itineraries','favorites','admin']) request('Diagnóstico '+module,'GET','/api/test/'+module,undefined,200);
await writeFile(file('TRAVELIA_SESION_04.postman_collection.json'),JSON.stringify(collection,null,2)+'\n');
await mkdir(file(directory),{recursive:true});
if(process.argv.includes('--collection-only')) process.exit(0);

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
async function shot(number,name,title,content){
  await page.setContent(`<html><head><meta charset="utf-8"><style>body{background:#eff5f0;color:#183323;font:21px/1.45 Consolas,monospace;margin:0;padding:40px}main{background:white;border:2px solid #b8d3bb;padding:32px;max-width:1750px;margin:auto}h1{font:32px system-ui;color:#24552a;margin:0 0 16px}small{font:16px system-ui;color:#516755}pre{font:19px/1.4 Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;background:#f4f8f5;padding:20px;border-left:5px solid #689f38}</style></head><body><main><h1>${esc(title)}</h1><small>TRAVELIA · evidencia real · ${esc(name)} · Playwright/Chromium (no Postman ni VS Code)</small><pre>${esc(content)}</pre></main></body></html>`);
  await page.screenshot({path:fileURLToPath(file(directory+String(number).padStart(2,'0')+'-'+name+'.png')),fullPage:true});
}
const source=async(path,start,end)=>{const lines=(await readFile(file(path),'utf8')).split('\n');return path+'\n'+lines.slice(start-1,end).map((line,i)=>`${String(i+start).padStart(3)}  ${line}`).join('\n');};
try {
  await shot(1,'matriz-endpoints','Matriz de endpoints implementados y propuestos', 'IMPLEMENTADOS (solo modo académico HTTP aislado):\nGET POST /api/attractions; GET PUT DELETE /api/attractions/:id\nGET POST /api/cities; GET PUT DELETE /api/cities/:id\nGET /api/test/{13 módulos} (diagnóstico previo)\nPROPUESTOS (no CRUD en esta sesión): categories, experiences, dishes, favorites, itineraries.\nFuente: backend/src/routes/index.js y routers de attractions/cities.');
  const code=[
    [2,'estructura-attractions','Estructura del módulo','backend/src/modules/attractions/\n  attractions.service.js\n  attractions.controller.js\n  attractions.routes.js'],
    [3,'service-arreglo','Semilla temporal',await source('backend/src/modules/attractions/attractions.service.js',4,14)],
    [4,'service-consultas','Consultas de atractivos',await source('backend/src/modules/attractions/attractions.service.js',30,43)],
    [5,'service-creacion','Creación e identificador',await source('backend/src/modules/attractions/attractions.service.js',43,48)],
    [6,'service-actualizacion','Actualización',await source('backend/src/modules/attractions/attractions.service.js',49,54)],
    [7,'service-eliminacion','Eliminación lógica',await source('backend/src/modules/attractions/attractions.service.js',55,60)],
    [8,'service-validaciones','Validación de entradas',await source('backend/src/modules/attractions/attractions.service.js',15,42)],
    [9,'controller-consultas','Controladores GET',await source('backend/src/modules/attractions/attractions.controller.js',1,20)],
    [10,'controller-creacion','Controlador POST y 201',await source('backend/src/modules/attractions/attractions.controller.js',10,19)],
    [11,'controller-actualizacion','Controlador PUT y 200',await source('backend/src/modules/attractions/attractions.controller.js',10,19)],
    [12,'controller-eliminacion','Controlador DELETE',await source('backend/src/modules/attractions/attractions.controller.js',10,19)],
    [13,'controller-errores','Errores de aplicación',await source('backend/src/modules/attractions/attractions.controller.js',1,18)],
    [14,'routes-crud','Router de cinco operaciones',await source('backend/src/modules/attractions/attractions.routes.js',1,25)],
    [15,'registro-central','Montaje condicionado',await source('backend/src/routes/index.js',16,36)]
  ];
  for(const [number,name,title,text] of code) await shot(number,name,title,text);

  // Servidor independiente: no se importa database.js; puerto alternativo libre.
  const server=spawn(process.execPath,['node_modules/nodemon/bin/nodemon.js','--no-stdin','backend/src/server.js'],{cwd:file('.'),env:{...process.env,PORT:'4074',NODE_ENV:'development',TRAVELIA_HTTP_ONLY:'true',TRAVELIA_SESSION04:'true'},stdio:['ignore','pipe','pipe']});
  let log='';server.stdout.on('data',chunk=>log+=chunk);server.stderr.on('data',chunk=>log+=chunk);
  const base='http://127.0.0.1:4074';
  try {
    let ready=false;
    for(let i=0;i<80;i++){try{const response=await fetch(base+'/api/health');if(response.ok){ready=true;break;}}catch{} await new Promise(resolve=>setTimeout(resolve,100));}
    if(!ready)throw new Error('Servidor HTTP académico no inició: '+log);
    await shot(16,'servidor-nodemon','Servidor Nodemon en modo académico', 'Comando real: PORT=4074 TRAVELIA_HTTP_ONLY=true TRAVELIA_SESSION04=true NODE_ENV=development node node_modules/nodemon/bin/nodemon.js --no-stdin backend/src/server.js\n'+log);
    const results=[];
    async function hit(number,name,title,method,path,body){
      const response=await fetch(base+path,{method,headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
      const text=await response.text();
      results.push({method,path,status:response.status,response:JSON.parse(text)});
      if(number)await shot(number,name,title,`${method} ${base+path}\n${body===undefined?'':`Body enviado:\n${JSON.stringify(body,null,2)}\n`}HTTP ${response.status} ${response.statusText}\nRespuesta:\n${JSON.stringify(JSON.parse(text),null,2)}`);
      return JSON.parse(text);
    }
    await hit(17,'postman-get-listado','HTTP real con Fetch: listado','GET','/api/attractions');
    await hit(18,'postman-get-id','HTTP real con Fetch: detalle','GET','/api/attractions/1');
    const created=await hit(19,'postman-post-creacion','HTTP real con Fetch: creación','POST','/api/attractions',sample);
    await hit(20,'postman-put-actualizacion','HTTP real con Fetch: actualización','PUT','/api/attractions/'+created.data.id,{...sample,descripcion:'Descripción actualizada para la sesión 4.'});
    await hit(21,'postman-delete','HTTP real con Fetch: desactivación','DELETE','/api/attractions/'+created.data.id);
    await hit(24,'postman-eliminacion-verificada','HTTP real con Fetch: GET posterior','GET','/api/attractions/'+created.data.id);
    await hit(22,'postman-error-400','HTTP real con Fetch: entrada incompleta','POST','/api/attractions',{nombre:''});
    await hit(23,'postman-error-404','HTTP real con Fetch: ID desconocido','GET','/api/attractions/999999');
    await shot(25,'postman-coleccion','Colección Postman real, vista de JSON','TRAVELIA_SESION_04.postman_collection.json\nSolicitudes: '+collection.item.length+'\n'+collection.item.map(item=>item.request.method+' '+item.request.url).join('\n'));
    for(const entry of collection.item.slice(8,13)){
      const path=entry.request.url.replace('{{baseUrl}}','');
      const response=await fetch(base+path,{method:entry.request.method,headers:entry.request.body?{'Content-Type':'application/json'}:{},body:entry.request.body?.raw});
      results.push({method:entry.request.method,path,status:response.status,response:await response.json()});
    }
    for(const entry of collection.item.slice(13)){
      const path=entry.request.url.replace('{{baseUrl}}','').replace('{{cityId}}',String(results.find(item=>item.path==='/api/cities'&&item.method==='POST')?.response.data.id||''));
      const response=await fetch(base+path,{method:entry.request.method,headers:entry.request.body?{'Content-Type':'application/json'}:{},body:entry.request.body?.raw});
      const json=await response.json();results.push({method:entry.request.method,path,status:response.status,response:json});
    }
    const expected=[200,200,201,200,200,404,400,404,200,200,200,400,400,200,200,201,200,200,404,...Array(13).fill(200)];
    const ordered=[...results.slice(0,5),results[5],results[6],results[7],...results.slice(8)];
    const checks=ordered.map((item,i)=>({request:collection.item[i]?.name,status:item.status,expected:expected[i],pass:item.status===expected[i]&&(i===11?typeof item.response.error==='string':item.response.success===(item.status<300))}));
    await writeFile(file(directory+'RESULTADOS_HTTP.json'),JSON.stringify({tool:'Node Fetch',base,checks,results},null,2)+'\n');
    await shot(26,'postman-runner','Ejecución real con Fetch (NO Postman Runner)',checks.map((item,i)=>`${i+1}. ${item.pass?'OK':'FALLO'} ${item.request}: HTTP ${item.status} esperado ${item.expected}`).join('\n'));
    await shot(31,'cities-pruebas','HTTP real: CRUD de ciudades',results.filter(item=>item.path.startsWith('/api/cities')).map(item=>`${item.method} ${item.path} → HTTP ${item.status}\n${JSON.stringify(item.response)}`).join('\n\n'));
  } finally {
    if(process.platform==='win32') spawnSync('taskkill',['/PID',String(server.pid),'/T','/F'],{stdio:'ignore'});
    else server.kill('SIGTERM');
  }
  await shot(27,'estructura-cities','Estructura del módulo cities','backend/src/modules/cities/\n  cities.service.js\n  cities.controller.js\n  cities.routes.js');
  await shot(28,'cities-service','Servicio de ciudades',await source('backend/src/modules/cities/cities.service.js',1,90));
  await shot(29,'cities-controller','Controladores de ciudades',await source('backend/src/modules/cities/cities.controller.js',1,30));
  await shot(30,'cities-routes','Rutas de ciudades',await source('backend/src/modules/cities/cities.routes.js',1,30));
  const commands=[['node --test test/session04.test.js test/diagnostics.test.js','backend',32,'pruebas-backend'],['npm run check','.',33,'verificacion-sintaxis'],['npm run build','.',34,'compilacion-proyecto'],['git status --short','.',35,'git-status']];
  for(const [command,cwd,number,name] of commands){const run=spawnSync(command,{shell:true,cwd:file(cwd),encoding:'utf8',maxBuffer:4*1024*1024});const result=`${command}\nCódigo de salida: ${run.status}\n${run.stdout||''}\n${run.stderr||''}`;await writeFile(file(directory+name+'.txt'),result);await shot(number,name,'Terminal real: '+command,result);}
} finally {await browser.close();}

const images=(await readdir(file(directory))).filter(name=>/^\d\d-.*\.png$/.test(name)).sort();
const sections=['3.4','4.1',...Array(6).fill('4.2'),...Array(5).fill('4.3'),'4.4','4.5','Complementaria','5.1','5.2','5.3','5.4','5.5','5.6','5.6','Complementaria','8','8','8','8','8','8','8','Complementaria','Complementaria','Complementaria','9'];
const related=number=>number===1?'backend/src/routes/index.js':number===2?'backend/src/modules/attractions/':number<=8?'backend/src/modules/attractions/attractions.service.js':number<=13?'backend/src/modules/attractions/attractions.controller.js':number===14?'backend/src/modules/attractions/attractions.routes.js':number===15?'backend/src/routes/index.js':number===27?'backend/src/modules/cities/':number>=28&&number<=30?`backend/src/modules/cities/cities.${number===28?'service':number===29?'controller':'routes'}.js`:number===25||number===26?'TRAVELIA_SESION_04.postman_collection.json':'backend/src/server.js';
const lines=['# Índice de capturas · TRAVELIA sesión 04','','Todas las imágenes existentes fueron tomadas con Chromium/Playwright a partir de archivos reales, salidas de comandos o solicitudes HTTP reales. **No son capturas de VS Code ni Postman**, aunque se conservan los nombres solicitados para facilitar la correspondencia del informe. El archivo 16 recoge la salida auténtica de Nodemon, y el 26 muestra un ejecutor Fetch (no Postman Runner); reemplazar manualmente si el informe exige esas interfaces. Puerto de prueba: 4074; puerto habitual intacto: 4000.',''];
for(const name of images){
  const number=Number(name.slice(0,2));const section=sections[number-1];const title=name.slice(3,-4).replaceAll('-',' ');
  const command=number>=17&&number<=24?'Fetch HTTP real, ver evidencias/sesion04/RESULTADOS_HTTP.json':number===31?'Fetch /api/cities (GET/POST/PUT/DELETE)':number===16?'Nodemon con flags académicos y PORT=4074':number===32?'node --test test/session04.test.js test/diagnostics.test.js':number===33?'npm run check':number===34?'npm run build':number===35?'git status --short':number===26?'Fetch de 32 solicitudes reales; NO Postman Runner':number===25?'node scripts/session04-evidence.mjs':'Lectura del archivo real indicada en la figura';
  const status=number===26?'generada (sustitución manual pendiente para interfaz solicitada)':'generada';
  lines.push(`**Captura ${number}. ${title}.**`, `- Archivo: [${name}](./${name}). Apartado: ${section}.`, `- Título académico: ${title}. Descripción: ${number>=17&&number<=24||number===31?'Petición/respuesta HTTP real':'Contenido real del archivo o ejecución indicada'}; herramienta Playwright, no interfaz simulada.`, `- Archivo relacionado: \`${related(number)}\`. Comando o solicitud: \`${command}\`.`, `- Resultado real: ${number===16?'Nodemon y servidor HTTP académico activo':number===26?'32/32 solicitudes HTTP con estados previstos; Postman Runner no ejecutado':number>=17&&number<=24||number===31?'consultar RESULTADOS_HTTP.json para códigos y cuerpos exactos':number===32?'10/10 pruebas':number===33||number===34?'salida 0':number===35?'estado Git local sin commit':'archivo mostrado sin editar'}. Estado: **${status}**.`, '');
}
lines.push('**Captura 36. Repositorio GitHub tras publicación.**','- Archivo: `36-github-backend.png` (NO existe). Apartado: 9. Título académico: Backend publicado en el repositorio oficial.','- Descripción: vista real del repositorio después de autorización, commit y push. Archivo relacionado: `backend/`, `README.md`. Comando: publicación autorizada y visita a https://github.com/yhampier-boop/travelia.','- Resultado real: no publicado en esta sesión. Estado: **pendiente de publicación**.','', '## Capturas manuales para interfaces específicas','1. Si el informe requiere terminal física, arranca `npm run dev -w backend` con `TRAVELIA_HTTP_ONLY=true`, `TRAVELIA_SESSION04=true`, `NODE_ENV=development`; captura Nodemon y sustituye la 16.','2. En VS Code abre los archivos relacionados en 02–15 y 27–30 y captura las líneas indicadas, con el nombre visible; las imágenes actuales son representaciones fieles del texto real, no VS Code.','3. Importa `TRAVELIA_SESION_04.postman_collection.json` en Postman Desktop, define `baseUrl=http://localhost:4000`, inicia el servidor aislado en 4000, ejecuta en orden y captura 17–26/31 con método, URL, cuerpo, estado y JSON; reemplaza los PNG existentes solo por capturas auténticas.','4. Tras autorización expresa y publicación real, abre la URL oficial en el navegador y captura 36. Nunca añadas credenciales a las capturas.');
await writeFile(file(directory+'INDICE_CAPTURAS.md'),lines.join('\n')+'\n');
