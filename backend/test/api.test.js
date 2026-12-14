import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {SMTPServer} from 'smtp-server';
import {app} from '../src/server.js';
import {pool,storePasswordReset,findUserByEmail} from '../src/database.js';
import {newResetToken} from '../src/passwordReset.js';
import {setTimeout as wait} from 'node:timers/promises';

let server,smtp,base,userId,token;
const email=`api-${randomUUID()}@example.test`;
const messages=[];
async function api(path,{body,auth,method=body?'POST':'GET'}={}){
 const response=await fetch(`${base}/api${path}`,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(auth?{Authorization:`Bearer ${auth}`}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data=response.status===204?null:await response.json();
 return {status:response.status,data};
}
before(async()=>{
 smtp=new SMTPServer({authOptional:true,disabledCommands:['STARTTLS'],logger:false,onData(stream,_session,callback){
  let raw='';stream.on('data',chunk=>raw+=chunk);stream.on('end',()=>{messages.push(raw.replace(/=\r?\n/g,'').replace(/=([\da-f]{2})/gi,(_,hex)=>String.fromCharCode(parseInt(hex,16))));callback();});
 }});
 await new Promise(resolve=>smtp.listen(0,'127.0.0.1',resolve));
 Object.assign(process.env,{SMTP_HOST:'127.0.0.1',SMTP_PORT:String(smtp.server.address().port),SMTP_FROM:'EcoTurismo <noreply@example.test>',SMTP_SECURE:'false',CLIENT_URL:'http://localhost:5173'});
 delete process.env.SMTP_USER;delete process.env.SMTP_PASSWORD;delete process.env.SMTP_PASS;
 server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
 base=`http://127.0.0.1:${server.address().port}`;
});
after(async()=>{
 if(userId)await pool.query('DELETE FROM users WHERE id=?',[userId]);
 if(server)await new Promise(resolve=>server.close(resolve));
 if(smtp)await new Promise(resolve=>smtp.close(resolve));
 await pool.end();
});

test('registro, acceso y rutas privadas mantienen su contrato',async()=>{
 assert.equal((await api('/trips')).status,401);
 const created=await api('/auth/register',{body:{name:'Prueba API',email,password:'Original-12345'}});
 assert.equal(created.status,201);userId=created.data.user.id;token=created.data.token;
 assert.equal(created.data.user.password_hash,undefined);
 assert.equal((await api('/auth/me',{auth:token})).status,200);
 assert.equal((await api('/auth/login',{body:{email,password:'incorrecta'}})).status,401);
});

test('API de moneda: catálogo y conversión desde backend; rechaza fechas y cantidades inválidas',async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=(url,options)=>{
    if(String(url).startsWith('https://api.frankfurter.dev/v2/currencies'))
      return Promise.resolve(new Response(JSON.stringify([{iso_code:'PEN',type:'currency',name:'Peruvian Sol'},
        {iso_code:'USD',type:'currency',name:'United States Dollar'}])));
    if(String(url).startsWith('https://api.frankfurter.dev/v2/rate/'))
      return Promise.resolve(new Response(JSON.stringify({base:'USD',quote:'PEN',date:'2020-01-02',rate:3.3})));
    return original(url,options);
  };
  try{
    const list=await api('/currency/currencies');assert.equal(list.status,200);assert.equal(list.data.currencies.length,2);
    const converted=await api('/currency/convert?base=USD&quote=PEN&amount=10&date=2020-01-02');
    assert.equal(converted.status,200);assert.equal(converted.data.converted,33);assert.equal(converted.data.date,'2020-01-02');
    assert.equal((await api('/currency/convert?base=USD&quote=PEN&amount=-1')).status,400);
    assert.equal((await api('/currency/convert?base=USD&quote=PEN&amount=1&date=2020-02-30')).status,400);
  }finally{globalThis.fetch=original;}
});

test('ficha pública de país: ISO verificable, ciudades filtradas y datos ajenos rechazados',async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=(url,options)=>{
    if(String(url).startsWith('https://countries.dev/alpha/PE'))
      return Promise.resolve(new Response(JSON.stringify({alpha2Code:'PE',name:'Peru',capital:'Lima',flag:'🇵🇪',currencies:[{code:'PEN',name:'Sol'}]})));
    if(String(url).startsWith('https://countries.dev/cities?'))
      return Promise.resolve(new Response(JSON.stringify([
        {geonameId:3941584,name:'Cusco',countryCode:'PE',latitude:-13.53188,longitude:-71.96701},
        {geonameId:1,name:'Otra',countryCode:'CL',latitude:-33,longitude:-70}] )));
    if(String(url).startsWith('https://api.first.org/'))return Promise.reject(new Error('sin red en test'));
    return original(url,options);
  };
  try{
    const data=await api('/country-info/PE?cities=1&city=Cusco');
    assert.equal(data.status,200);assert.equal(data.data.country.capital,'Lima');
    assert.equal(data.data.cities.length,1);assert.equal(data.data.cities[0].name,'Cusco');
    assert.equal((await api('/country-info/PE?city=%2F%2F')).status,400);
    assert.equal((await api('/country-info/XX')).status,404);
  }finally{globalThis.fetch=original;}
});

test('endpoints turísticos: sin contacto no consultan Wikimedia ni Overpass',async()=>{
  const previous=process.env.TRAVELIA_API_CONTACT_EMAIL;
  delete process.env.TRAVELIA_API_CONTACT_EMAIL;
  try{
    const status=await api('/tourism/status');assert.equal(status.status,200);assert.equal(status.data.configured,false);
    const pois=await api('/tourism/pois?lat=-13.53&lon=-71.97');
    assert.equal(pois.status,200);assert.equal(pois.data.unavailable,true);assert.deepEqual(pois.data.places,[]);
    const wiki=await api('/tourism/wiki?osmId=node%2F123&countryCode=PE&lat=-13.53&lon=-71.97');
    assert.equal(wiki.status,200);assert.equal(wiki.data.article,null);
  }finally{if(previous)process.env.TRAVELIA_API_CONTACT_EMAIL=previous;}
});

test('Wikimedia no admite Q arbitrario del navegador sin objeto OSM',async()=>{
  const previous=process.env.TRAVELIA_API_CONTACT_EMAIL;
  process.env.TRAVELIA_API_CONTACT_EMAIL='contacto@example.test';
  try{
    const response=await api('/tourism/wiki?qid=Q123&countryCode=PE&lat=-13.53&lon=-71.97');
    assert.equal(response.status,400);
    assert.equal((await api('/tourism/wiki?osmId=node%2F0&countryCode=PE&lat=-13.53&lon=-71.97')).status,400);
  }finally{if(previous)process.env.TRAVELIA_API_CONTACT_EMAIL=previous;else delete process.env.TRAVELIA_API_CONTACT_EMAIL;}
});
test('ficha editorial de ciudad rechaza destinos sin tipo y geografía verificados',async()=>{
  const previous=process.env.TRAVELIA_API_CONTACT_EMAIL;
  delete process.env.TRAVELIA_API_CONTACT_EMAIL;
  try{
    const destinations=(await api('/destinations')).data.destinations;
    const attraction=destinations.find(item=>item.category!=='Ciudad');
    assert.ok(attraction);
    assert.equal((await api(`/tourism/destination-city/${encodeURIComponent(attraction.id)}`)).status,400);
    assert.equal((await api('/tourism/destination-city/inexistente')).status,404);
  }finally{if(previous===undefined)delete process.env.TRAVELIA_API_CONTACT_EMAIL;else process.env.TRAVELIA_API_CONTACT_EMAIL=previous;}
});

test('Wikimedia exige etiqueta Wikidata del objeto OSM devuelto por Overpass',async()=>{
  const previous=process.env.TRAVELIA_API_CONTACT_EMAIL,original=globalThis.fetch;
  process.env.TRAVELIA_API_CONTACT_EMAIL='contacto@example.test';
  let external=0;
  globalThis.fetch=(url,options)=>{
    if(String(url)==='https://overpass.private.coffee/api/interpreter'){
      external++;
      assert.match(options.headers['User-Agent'],/TRAVELIA/);
      return Promise.resolve(new Response(JSON.stringify({elements:[
        {type:'node',id:987654321,lat:-10.1,lon:-70.1,tags:{name:'Lugar de prueba',tourism:'museum'}}
       ]}),{headers:{'Content-Type':'application/json'}}));
    }
    if(String(url).includes('wikidata.org')||String(url).includes('wikipedia.org'))throw new Error('No se debe consultar Wikimedia sin Q de OSM');
    return original(url,options);
  };
  try{
    const response=await api('/tourism/wiki?osmId=node%2F987654321&countryCode=PE&lat=-10.1&lon=-70.1');
    assert.equal(response.status,200);assert.equal(response.data.article,null);assert.equal(external,1);
  }finally{globalThis.fetch=original;if(previous)process.env.TRAVELIA_API_CONTACT_EMAIL=previous;else delete process.env.TRAVELIA_API_CONTACT_EMAIL;}
});

test('avión: calcular, guardar, editar, duplicar y eliminar sin duración ni vuelos inventados',async()=>{
 const route=await api('/routes',{body:{mode:'flight',coordinates:[{lat:-12.0464,lon:-77.0428},{lat:-13.5319,lon:-71.9675}]}});
 assert.equal(route.data.source,'air-direct');assert.equal(route.data.totalMinutes,null);assert.ok(route.data.totalKm>0);
 const payload={title:'Vuelo de prueba',startDate:'2027-01-01',endDate:'2027-01-03',mode:'flight',stops:[{destination_id:'lima'},{destination_id:'cusco'}]};
 const saved=await api('/trips',{auth:token,body:payload});
 assert.equal(saved.status,201);const trip=saved.data.trip;
 assert.equal(trip.transport_mode,'flight');assert.equal(trip.route_source,'air-direct');assert.equal(trip.route_total_minutes,null);
 assert.equal(trip.segments[0].estimated_minutes,null);assert.ok(trip.segments[0].estimated_distance_km>0);
 assert.equal((await api(`/trips/${trip.id}`,{auth:token,method:'PUT',body:{...payload,title:'Vuelo actualizado'}})).status,200);
 const copy=await api(`/trips/${trip.id}/duplicate`,{auth:token,method:'POST'});
 assert.equal(copy.status,201);assert.equal(copy.data.trip.route_total_minutes,null);assert.equal(copy.data.trip.segments[0].estimated_minutes,null);
 assert.equal((await api(`/trips/${trip.id}`,{auth:token,method:'DELETE'})).status,204);
 assert.equal((await api(`/trips/${trip.id}`,{auth:token})).status,404);
});

test('rutas terrestres sin proveedor: conserva paradas, no inventa kilómetros ni minutos',async()=>{
  const previous=process.env.OPENROUTESERVICE_API_KEY;
  delete process.env.OPENROUTESERVICE_API_KEY;
  let id;
  try {
    const response=await api('/routes',{body:{mode:'walking',coordinates:[{lat:-12.0464,lon:-77.0428},{lat:-13.5319,lon:-71.9675}]}});
    assert.equal(response.status,200);assert.equal(response.data.source,'unavailable');assert.equal(response.data.totalKm,null);
    const saved=await api('/trips',{auth:token,body:{title:'Recorrido sin proveedor',startDate:'2027-01-01',endDate:'2027-01-03',mode:'walking',stops:[{destination_id:'lima'},{destination_id:'cusco'}]}});
    assert.equal(saved.status,201);id=saved.data.trip.id;
    assert.equal(saved.data.trip.route_source,'unavailable');assert.equal(saved.data.trip.route_total_km,null);
    assert.equal(saved.data.trip.route_total_minutes,null);
    assert.equal(saved.data.trip.segments[0].estimated_distance_km,null);
    assert.equal(saved.data.trip.segments[0].estimated_minutes,null);
    assert.equal((await api(`/trips/${id}`,{auth:token})).data.trip.segments[0].estimated_distance_km,null);
  } finally {
    if(id)await api(`/trips/${id}`,{auth:token,method:'DELETE'});
    if(previous===undefined)delete process.env.OPENROUTESERVICE_API_KEY;else process.env.OPENROUTESERVICE_API_KEY=previous;
  }
});

test('un segundo usuario no puede listar, leer, editar, duplicar ni borrar viajes ajenos',async()=>{
  const other=await api('/auth/register',{body:{name:'Viajero aislado',email:`isolated-${randomUUID()}@example.test`,password:'Solo-prueba-12345'}});
  assert.equal(other.status,201);
  const payload={title:'Privado de prueba',startDate:'2027-02-01',endDate:'2027-02-03',mode:'flight',stops:[{destination_id:'lima'},{destination_id:'cusco'}]};
  let tripId;
  try {
    const saved=await api('/trips',{auth:token,body:payload});assert.equal(saved.status,201);
    tripId=saved.data.trip.id;
    assert.equal((await api('/trips',{auth:other.data.token})).data.trips.some(trip=>trip.id===tripId),false);
    assert.equal((await api(`/trips/${tripId}`,{auth:other.data.token})).status,404);
    assert.equal((await api(`/trips/${tripId}`,{auth:other.data.token,method:'PUT',body:payload})).status,404);
    assert.equal((await api(`/trips/${tripId}/duplicate`,{auth:other.data.token,method:'POST'})).status,404);
    assert.equal((await api(`/trips/${tripId}`,{auth:other.data.token,method:'DELETE'})).status,404);
    assert.equal((await api(`/trips/${tripId}`,{auth:token})).status,200);
  } finally {
    if(tripId)await api(`/trips/${tripId}`,{auth:token,method:'DELETE'});
    await pool.query('DELETE FROM users WHERE id=?',[other.data.user.id]);
  }
});

test('validación de formularios, coordenadas vacías y filtros de catálogo',async()=>{
 assert.equal((await api('/weather?lat=&lon=')).status,400);
 assert.equal((await api('/routes',{body:{mode:'flight',coordinates:[{lat:null,lon:0},{lat:0,lon:0}]}})).status,400);
 const list=await api('/destinations?country=Per%C3%BA&category=Cultura&city=Cusco');
 assert.equal(list.status,200);assert.ok(list.data.destinations.length);assert.ok(list.data.destinations.every(d=>d.country==='Perú'&&d.category==='Cultura'));
 const countries=await api('/countries');assert.ok(countries.data.countries.length>=249);
 assert.equal((await api('/destinations/ensure',{body:{name:'No firmado',lat:0,lon:0}})).status,400);
});

test('SMTP sin configurar informa el bloqueo; no expone enlaces ni tokens',async()=>{
 const host=process.env.SMTP_HOST;delete process.env.SMTP_HOST;
 try {const result=await api('/auth/forgot-password',{body:{email}});assert.equal(result.status,503);assert.match(result.data.error,/no está configurado/);}
 finally {process.env.SMTP_HOST=host;}
});

test('sugerencias firmadas conservan proveedor, categoría y coordenadas al añadirlas',async()=>{
 // Respuesta de prueba SOLO para este caso: nunca se usa como dato de producción.
 const original=globalThis.fetch;let destinationId;
 const weatherKey=process.env.OPENWEATHER_API_KEY;delete process.env.OPENWEATHER_API_KEY;
 const query=`Firma-${randomUUID()}`;
 globalThis.fetch=async(url,options)=>String(url).startsWith('https://photon.komoot.io/')
  ?new Response(JSON.stringify({features:[{geometry:{coordinates:[2.1,48.1]},properties:{name:query,countrycode:'FR',city:'Paris',osm_key:'tourism',osm_value:'museum'}}]}),{status:200})
  :original(url,options);
 try {
  const response=await api(`/places?search=${query}`);
  const place=response.data.places[0];assert.ok(place.proof);assert.equal(place.source,'photon');
  const ensured=await api('/destinations/ensure',{body:{proof:place.proof,lat:0,lon:0}});
  assert.equal(ensured.status,200);destinationId=ensured.data.destination.id;
  assert.equal(ensured.data.destination.lat,48.1);assert.equal(ensured.data.destination.category,'Cultura');
  assert.equal(ensured.data.destination.provider,'photon');
  assert.equal((await api('/destinations/ensure',{body:{proof:place.proof+'alterado'}})).status,400);
 } finally {globalThis.fetch=original;if(weatherKey)process.env.OPENWEATHER_API_KEY=weatherKey;if(destinationId)await pool.query('DELETE FROM destinations WHERE id=?',[destinationId]);}
});

test('recuperación envía correo por SMTP local, almacena solo hash y revoca sesiones',async()=>{
 const request=await api('/auth/forgot-password',{body:{email}});
 assert.equal(request.status,202);assert.equal(request.data.token,undefined);
 for(let i=0;i<100&&!messages.length;i++)await wait(20);
 assert.equal(messages.length,1);
 const resetToken=messages[0].match(/#token=([a-f0-9]{64})/)?.[1];
 assert.ok(resetToken,'El SMTP local debe recibir un enlace válido');
 const [[row]]=await pool.query('SELECT * FROM password_reset_tokens WHERE user_id=? AND used_at IS NULL',[userId]);
 assert.notEqual(row.token_hash,resetToken);
 const updated=await api('/auth/reset-password',{body:{token:resetToken,password:'Nueva-clave-12345'}});
 assert.equal(updated.status,200);
 assert.equal((await api('/auth/me',{auth:token})).status,401);
 assert.equal((await api('/auth/login',{body:{email,password:'Original-12345'}})).status,401);
 assert.equal((await api('/auth/login',{body:{email,password:'Nueva-clave-12345'}})).status,200);
 assert.equal((await api('/auth/reset-password',{body:{token:resetToken,password:'Otra-clave-12345'}})).status,400);
 const unknown=await api('/auth/forgot-password',{body:{email:'no-existe@example.test'}});
 assert.deepEqual(unknown,request);
});

test('enlaces vencidos, sustituidos y consumo concurrente de un solo uso',async()=>{
 const expired=newResetToken();await storePasswordReset(userId,expired.hash,Date.now()-1000);
 assert.equal((await api('/auth/reset-password',{body:{token:expired.token,password:'Otra-clave-12345'}})).status,400);
 const previous=newResetToken(),current=newResetToken();
 await storePasswordReset(userId,previous.hash,previous.expiresAt);await storePasswordReset(userId,current.hash,current.expiresAt);
 assert.equal((await api('/auth/reset-password',{body:{token:previous.token,password:'Otra-clave-12345'}})).status,400);
 const results=await Promise.all([1,2].map(()=>api('/auth/reset-password',{body:{token:current.token,password:'Final-clave-12345'}})));
 assert.deepEqual(results.map(r=>r.status).sort(),[200,400]);
 assert.equal((await findUserByEmail(email)).auth_version,2);
});

test('la recuperación limita solicitudes HTTP y mantiene respuestas neutrales',async()=>{
 const a=await api('/auth/forgot-password',{body:{email:'limite-uno@example.test'}});
 const b=await api('/auth/forgot-password',{body:{email:'limite-dos@example.test'}});
 assert.equal(a.status,202);assert.deepEqual(a,b);
 const response=await fetch(`${base}/api/auth/forgot-password`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'limite-tres@example.test'})});
 assert.equal(response.status,429);assert.ok(Number(response.headers.get('Retry-After'))>0);
 assert.match((await response.json()).error,/Demasiadas consultas/);
});
