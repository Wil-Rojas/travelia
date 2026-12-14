import test from 'node:test';
import assert from 'node:assert/strict';

delete process.env.OPENROUTESERVICE_API_KEY;
delete process.env.OPENWEATHER_API_KEY;
delete process.env.UNSPLASH_ACCESS_KEY;

const { normalizeCoordinates, getRoute, getWeather, getPhotos, normalizeGeocodeResult, countryDisplayName, searchCities, countryEnglishName, destinationPhotoQueries, normalizeOpenWeather } = await import('../src/integrations.js');

test('pronóstico OpenWeather de 3 h: fecha local, probabilidad real y campos ausentes sin inventar UV/alertas',()=>{
 const dt=Math.floor(Date.parse('2026-12-12T00:00:00Z')/1000);
 const value=normalizeOpenWeather({main:{temp:18.5,feels_like:17.4,humidity:70,temp_min:18,temp_max:19},
   wind:{speed:2},visibility:8500,sys:{sunrise:dt-3600,sunset:dt+3600},weather:[{description:'nubes'}]},
   {city:{timezone:-5*3600},list:[{dt,main:{temp:20,humidity:60},pop:0.4,rain:{'3h':1.25},wind:{speed:3},weather:[{description:'lluvia'}]}]});
 assert.equal(value.hourly[0].date,'2026-12-11');
 assert.equal(value.hourly[0].localTime,'19:00');
 assert.equal(value.hourly[0].precipitationProbabilityPercent,40);
 assert.equal(value.hourly[0].precipitationMm3h,1.25);
 assert.equal(value.current.visibilityKm,8.5);
 assert.equal(value.forecast[0].date,'2026-12-11');
 assert.equal(Object.hasOwn(value,'uvIndex'),false);
 assert.throws(()=>normalizeOpenWeather({main:{temp:20}},{list:[{dt:0}]}),/intervalos horarios/);
});
const {normalizePhoton,searchWorld,tourismQuery}=await import('../src/places.js');
const {currencies,conversion}=await import('../src/providers/frankfurter.js');
const {normalizeCountry,normalizeCities,countryDetails,countryCities}=await import('../src/providers/countriesDev.js');
const {normalizeOsm,tourismPois,overpassStatus,overpassShouldFallback,filterOsmPlaces}=await import('../src/providers/overpass.js');
test('filtrar OSM distingue locales gastronómicos, patrimonio y naturaleza sin inventar platos',()=>{
  const places=[{tag:'amenity=restaurant'},{tag:'amenity=marketplace'},
    {tag:'historic=monument'},{tag:'route=hiking'},{tag:'tourism=hotel'}];
  assert.equal(filterOsmPlaces(places,'todos').length,5);
  assert.deepEqual(filterOsmPlaces(places,'gastronomia').map(place=>place.tag),['amenity=restaurant','amenity=marketplace']);
  assert.equal(filterOsmPlaces(places,'patrimonio')[0].tag,'historic=monument');
  assert.equal(filterOsmPlaces(places,'naturaleza')[0].tag,'route=hiking');
  assert.throws(()=>filterOsmPlaces(places,'desconocido'));
});
const {verifyEntity,normalizeCommons,wikiPoi}=await import('../src/providers/wikimedia.js');
const {tourismUserAgent}=await import('../src/providers/tourismContact.js');
const {geonamesCities,geonamesCityDetails,geonamesConfigured,normalizeGeoNames}=await import('../src/providers/geonames.js');

test('GeoNames: cuenta propia opcional, ISO y elevación validados sin usar demo',async()=>{
  const original=globalThis.fetch,previous=process.env.GEONAMES_USERNAME;
  delete process.env.GEONAMES_USERNAME;
  try{assert.equal(geonamesConfigured(),false);assert.equal(await geonamesCities('PE','Cusco'),null);
    process.env.GEONAMES_USERNAME='demo';assert.equal(geonamesConfigured(),false);
    const result=normalizeGeoNames({totalResultsCount:2,geonames:[
       {geonameId:3941584,name:'Cusco',countryCode:'PE',fcl:'P',fcode:'PPLA',lat:'-13.53',lng:'-71.97',srtm3:3399,population:400000},
      {geonameId:22,name:'Cusco',countryCode:'BO',lat:'-13.53',lng:'-71.97'}]},'PE');
     assert.equal(result.cities.length,1);assert.equal(result.cities[0].elevation,3399);
     assert.equal(result.cities[0].featureCode,'PPLA');
     assert.equal(normalizeGeoNames({totalResultsCount:3,geonames:[
       {geonameId:3941583,name:'Departamento de Cusco',countryCode:'PE',fcl:'A',fcode:'ADM1',lat:'-13',lng:'-72'},
       {geonameId:3947037,name:'Nevado Auzangate',countryCode:'PE',fcl:'T',fcode:'MT',lat:'-13',lng:'-72'},
       {geonameId:6300825,name:'Cusco Airport',countryCode:'PE',fcl:'S',fcode:'AIRP',lat:'-13',lng:'-72'}]},'PE').cities.length,0);
    assert.throws(()=>normalizeGeoNames({status:{value:18}},'PE'),/no devolvió/);
    process.env.GEONAMES_USERNAME='cuenta_prueba';let sent='';
    globalThis.fetch=async url=>{sent=String(url);return new Response(JSON.stringify({totalResultsCount:1,geonames:[
       {geonameId:3941584,name:'Cusco',countryCode:'PE',fcl:'P',fcode:'PPLA',lat:'-13.53',lng:'-71.97'}]}));};
    assert.equal((await geonamesCities('PE','Cusco',2)).cities[0].id,3941584);
    assert.match(sent,/startRow=10/);assert.match(sent,/secure\.geonames\.org/);
  }finally{globalThis.fetch=original;if(previous)process.env.GEONAMES_USERNAME=previous;else delete process.env.GEONAMES_USERNAME;}
});
test('GeoNames verifica ID, país y tipo antes de adjuntar zona horaria y nombres',async()=>{
  const original=globalThis.fetch,before=process.env.GEONAMES_USERNAME;
  process.env.GEONAMES_USERNAME='cuenta_prueba';
  const sent=[];
  globalThis.fetch=async url=>{
    sent.push(String(url));
    return new Response(JSON.stringify(String(url).includes('/getJSON')?
      {geonameId:3941584,countryCode:'PE',fcl:'P',fcode:'PPLA',name:'Cusco',lat:'-13.53188',lng:'-71.96701',
        alternateNames:[{lang:'es',name:'Cuzco'},{lang:'xx',name:'No mostrar'}]}:
      {timezoneId:'America/Lima',gmtOffset:-5}));
  };
  try{
    const detail=await geonamesCityDetails(3941584,'PE');
    assert.equal(detail.city.id,3941584);assert.equal(detail.timezone.id,'America/Lima');
    assert.deepEqual(detail.alternateNames,[{language:'es',name:'Cuzco'}]);assert.equal(sent.length,2);
    assert.equal(await geonamesCityDetails(3941584,'CL').catch(()=>null),null);
    assert.equal(sent.length,3); // Se rechaza antes de consultar el huso de un país incorrecto.
  }finally{globalThis.fetch=original;if(before===undefined)delete process.env.GEONAMES_USERNAME;else process.env.GEONAMES_USERNAME=before;}
});

test('Wikimedia y Overpass no realizan tráfico sin contacto real configurado',async()=>{
  const before=process.env.TRAVELIA_API_CONTACT_EMAIL;delete process.env.TRAVELIA_API_CONTACT_EMAIL;
  const original=globalThis.fetch;globalThis.fetch=()=>{throw new Error('No debe consultar servicios externos');};
  try{assert.equal(tourismUserAgent(),null);assert.equal((await tourismPois(-13.53,-71.97)).unavailable,true);
     assert.equal(await wikiPoi({qid:'Q123',countryCode:'PE',lat:-13.53,lon:-71.97}),null);}
  finally{globalThis.fetch=original;if(before)process.env.TRAVELIA_API_CONTACT_EMAIL=before;}
});
test('Wikimedia identifica aplicación y repositorio solamente con contacto válido',()=>{
  const before=process.env.TRAVELIA_API_CONTACT_EMAIL;
  try{
    process.env.TRAVELIA_API_CONTACT_EMAIL='no-es-contacto';assert.equal(tourismUserAgent(),null);
    process.env.TRAVELIA_API_CONTACT_EMAIL='responsable@example.org';
    assert.equal(tourismUserAgent(),'TRAVELIA/1.0 (https://github.com/yhampier-boop/travelia; responsable@example.org)');
  }finally{if(before===undefined)delete process.env.TRAVELIA_API_CONTACT_EMAIL;else process.env.TRAVELIA_API_CONTACT_EMAIL=before;}
});

test('Overpass limita resultados y conserva OSM ID, geografía y etiquetas sin inventar horarios',()=>{
  const body={osm3s:{timestamp_osm_base:'2026-12-09T12:00:00Z'},elements:[
    {type:'node',id:1,lat:-13.53,lon:-71.97,tags:{name:'Museo real',tourism:'museum',wikidata:'Q123',wheelchair:'yes'}},
    {type:'node',id:2,lat:10,lon:10,tags:{name:'Museo homónimo',tourism:'museum'}},
    {type:'way',id:3,center:{lat:-13.53,lon:-71.97},tags:{name:'Café real',amenity:'cafe',opening_hours:'Mo-Fr 10:00-17:00'}},
    {type:'node',id:5,lat:-13.51,lon:-71.97,tags:{name:'Fuera del radio',tourism:'museum'}},
    {type:'node',id:4,lat:-13.53,lon:-71.97,tags:{name:'Sin categoría',shop:'clothes'}}]};
  const result=normalizeOsm(body,-13.53,-71.97);
  assert.equal(result.places.length,2);assert.equal(result.places[0].id,'node/1');
  assert.equal(result.places[0].wikidata,'Q123');assert.equal(result.places[0].openingHours,null);
  assert.equal(result.places[1].openingHours,'Mo-Fr 10:00-17:00');
  assert.throws(()=>normalizeOsm({elements:null},0,0),/incompleta/);
});
test('OSM distingue playa, sendero, alojamiento y transporte sin declarar reservas verificadas',()=>{
  const tags=[{natural:'beach'},{route:'hiking'},{tourism:'hotel'},{amenity:'marketplace'},{railway:'station'}];
  const body={elements:tags.map((tag,index)=>({type:'node',id:index+11,lat:-13.53,lon:-71.97,tags:{name:`Objeto ${index}`, ...tag}}))};
  const places=normalizeOsm(body,-13.53,-71.97).places;
  assert.equal(places.length,5);
  assert.deepEqual(places.map(item=>item.tag),['natural=beach','route=hiking','tourism=hotel','amenity=marketplace','railway=station']);
  assert.ok(places.every(item=>!('price' in item)&&!('availability' in item)));
});
test('Overpass recupera un error HTML 200 mediante instancia permitida sin inventar datos',async()=>{
  const original=globalThis.fetch,before=process.env.TRAVELIA_API_CONTACT_EMAIL;
  process.env.TRAVELIA_API_CONTACT_EMAIL='responsable@example.org';
  const calls=[];
  globalThis.fetch=async url=>{
    calls.push(String(url));
    return String(url).includes('private.coffee')?
      new Response('<html><title>OSM3S Response</title></html>',{headers:{'Content-Type':'text/html'}}):
      new Response(JSON.stringify({elements:[{type:'node',id:77,lat:-12.5,lon:-71.5,tags:{name:'Museo',tourism:'museum'}}]}),
        {headers:{'Content-Type':'application/json'}});
  };
  try{
    const beforeRequests=overpassStatus.requests;
    const result=await tourismPois(-12.5,-71.5);
    assert.match(result.source,/VK Maps/);assert.equal(result.places[0].id,'node/77');
    assert.equal(calls.length,2);assert.match(calls[0],/private\.coffee/);assert.match(calls[1],/maps\.vk\.com/);
    assert.equal(overpassStatus.requests-beforeRequests,2,'Solo se cuentan los dos intentos HTTP reales.');
  }finally{globalThis.fetch=original;if(before===undefined)delete process.env.TRAVELIA_API_CONTACT_EMAIL;else process.env.TRAVELIA_API_CONTACT_EMAIL=before;}
});
test('Overpass no usa instancia alternativa para evadir HTTP 429 o acceso denegado',async()=>{
  assert.equal(overpassShouldFallback({code:'RATE_LIMIT'}),false);
  assert.equal(overpassShouldFallback({code:'ACCESS_DENIED'}),false);
  const original=globalThis.fetch,before=process.env.TRAVELIA_API_CONTACT_EMAIL,clock=Date.now;
  process.env.TRAVELIA_API_CONTACT_EMAIL='responsable@example.org';
  Date.now=()=>clock()+40_000;
  let calls=0;
  globalThis.fetch=async()=>{calls++;return new Response('quota',{status:429,headers:{'Retry-After':'60'}});};
  try{await assert.rejects(tourismPois(-11.5,-71.5),/temporalmente/);assert.equal(calls,1);}
  finally{Date.now=clock;globalThis.fetch=original;
    if(before===undefined)delete process.env.TRAVELIA_API_CONTACT_EMAIL;else process.env.TRAVELIA_API_CONTACT_EMAIL=before;}
});
test('Overpass limita concurrencia por proceso sin enviar consultas paralelas',async()=>{
  const original=globalThis.fetch,before=process.env.TRAVELIA_API_CONTACT_EMAIL,clock=Date.now;
  process.env.TRAVELIA_API_CONTACT_EMAIL='responsable@example.org';
  Date.now=()=>clock()+120_000;
  let release,calls=0;
  const gate=new Promise(resolve=>{release=resolve;});
  globalThis.fetch=async()=>{calls++;await gate;
    return new Response(JSON.stringify({elements:[]}),{headers:{'Content-Type':'application/json'}});};
  try{
    const first=tourismPois(-12.01,-70.01);
    await new Promise(resolve=>setImmediate(resolve));
    await assert.rejects(tourismPois(-12.11,-70.11),/curso/);
    release();await first;assert.equal(calls,1);
  }finally{release();Date.now=clock;globalThis.fetch=original;
    if(before===undefined)delete process.env.TRAVELIA_API_CONTACT_EMAIL;else process.env.TRAVELIA_API_CONTACT_EMAIL=before;}
});

test('Wikidata rechaza entidad homónima de otro país y Commons sin autor o licencia admisible',()=>{
  const city={id:'Q123',claims:{P31:[{mainsnak:{datavalue:{value:{id:'Q33506'}}}}],P17:[{mainsnak:{datavalue:{value:{id:'Q419'}}}}],
    P625:[{mainsnak:{datavalue:{value:{latitude:-13.5319,longitude:-71.9675}}}}]},sitelinks:{eswiki:{title:'Museo del Cusco'}}};
  const country={id:'Q419',claims:{P297:[{mainsnak:{datavalue:{value:'PE'}}}]}};
  assert.equal(verifyEntity(city,country,{lat:-13.53,lon:-71.97,countryCode:'PE'}).language,'es');
  assert.equal(verifyEntity(city,country,{lat:-13.53,lon:-71.97,countryCode:'CL'}),null);
  assert.equal(verifyEntity(city,country,{lat:48.85,lon:2.35,countryCode:'PE'}),null);
  const geoCity={...city,claims:{...city.claims,P31:[{mainsnak:{datavalue:{value:{id:'Q515'}}}}],
    P1566:[{mainsnak:{datavalue:{value:'3941584'}}}]}};
  assert.equal(verifyEntity(geoCity,country,{lat:-13.54,lon:-71.98,countryCode:'PE'},{geonamesId:3941584})?.qid,'Q123');
  const metro={...geoCity,claims:{...geoCity.claims,
    P31:[{mainsnak:{datavalue:{value:{id:'Q200250'}}}}],
    P1566:[{mainsnak:{datavalue:{value:'123'}}},{mainsnak:{datavalue:{value:'3941584'}}}]}};
  assert.equal(verifyEntity(metro,country,{lat:-13.54,lon:-71.98,countryCode:'PE'},{geonamesId:3941584})?.qid,'Q123');
  assert.equal(verifyEntity(geoCity,country,{lat:-13.54,lon:-71.98,countryCode:'PE'},{geonamesId:123}),null);
  assert.equal(verifyEntity(geoCity,country,{lat:48.85,lon:2.35,countryCode:'PE'},{geonamesId:3941584}),null);
  const image={query:{pages:{1:{title:'File:Foto.jpg',imageinfo:[{thumburl:'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/Foto.jpg/640px-Foto.jpg',
    extmetadata:{LicenseShortName:{value:'CC BY-SA 4.0'},LicenseUrl:{value:'https://creativecommons.org/licenses/by-sa/4.0/'},Artist:{value:'<a>Autora</a>'}}}]}}}};
  assert.equal(normalizeCommons(image,'Foto.jpg').author,'Autora');
  image.query.pages[1].imageinfo[0].extmetadata.LicenseUrl.value='https://creativecommons.org/licenses/by-sa/4.0';
  assert.equal(normalizeCommons(image,'Foto.jpg')?.license,'CC BY-SA 4.0');
   const metadata=image.query.pages[1].imageinfo[0].extmetadata;
   metadata.LicenseShortName.value='CC BY 2.0';metadata.LicenseUrl.value='https://creativecommons.org/licenses/by/2.0';
   assert.equal(normalizeCommons(image,'Foto.jpg')?.license,'CC BY 2.0');
   metadata.LicenseShortName.value='CC BY-SA 4.0';metadata.LicenseUrl.value='https://creativecommons.org/licenses/by-sa/4.0/';
  image.query.pages[1].imageinfo[0].extmetadata.LicenseUrl.value='https://creativecommons.org/licenses/by/4.0/';
  assert.equal(normalizeCommons(image,'Foto.jpg'),null,'Una URL BY no acredita una licencia BY-SA');
  image.query.pages[1].imageinfo[0].extmetadata.LicenseUrl.value='https://creativecommons.org/licenses/by-sa/4.0/';
  delete image.query.pages[1].imageinfo[0].extmetadata.Artist;
  assert.equal(normalizeCommons(image,'Foto.jpg'),null);
   Object.assign(metadata,{Artist:{value:'Autor identificado'},LicenseShortName:{value:'Public domain'},
    License:{value:'pd'},UsageTerms:{value:'Public domain'}});
  delete metadata.LicenseUrl;
  assert.equal(normalizeCommons(image,'Foto.jpg')?.license,'Public domain');
  metadata.Restrictions={value:'Restrictions'};
  assert.equal(normalizeCommons(image,'Foto.jpg'),null);
});

test('Wikimedia solo entrega texto y Commons tras comprobar Q, P17, ISO, coordenadas y licencia',async()=>{
  const before=process.env.TRAVELIA_API_CONTACT_EMAIL,original=globalThis.fetch;
  process.env.TRAVELIA_API_CONTACT_EMAIL='contacto@example.test';
  let calls=0;
  globalThis.fetch=async(url,options)=>{
    calls++;assert.match(options.headers['User-Agent'],/TRAVELIA.*contacto@example.test/);
    const request=new URL(String(url));let body;
    if(request.hostname==='www.wikidata.org'){
      const id=request.searchParams.get('ids');
      body={entities:{[id]:id==='Q123'?{id,claims:{P31:[{mainsnak:{datavalue:{value:{id:'Q33506'}}}}],P17:[{mainsnak:{datavalue:{value:{id:'Q419'}}}}],
        P625:[{mainsnak:{datavalue:{value:{latitude:-13.53,longitude:-71.97}}}}],
        P18:[{mainsnak:{datavalue:{value:'Foto.jpg'}}}]},sitelinks:{eswiki:{title:'Museo real'}}}:
        {id,claims:{P297:[{mainsnak:{datavalue:{value:'PE'}}}]}}}};
    }else if(request.hostname==='es.wikipedia.org')body={query:{pages:{1:{pageid:1,title:'Museo real',pageprops:{wikibase_item:'Q123'},extract:'Texto de prueba',revisions:[{timestamp:'2026-12-09T00:00:00Z'}]}}}};
    else body={query:{pages:{1:{title:'File:Foto.jpg',imageinfo:[{thumburl:'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Foto.jpg/640px-Foto.jpg',
      extmetadata:{LicenseShortName:{value:'CC BY 4.0'},LicenseUrl:{value:'https://creativecommons.org/licenses/by/4.0/'},Artist:{value:'Autora'}}}]}}}};
    return new Response(JSON.stringify(body));
  };
  try{const result=await wikiPoi({qid:'Q123',countryCode:'PE',lat:-13.53,lon:-71.97});
    assert.equal(result.language,'es');assert.equal(result.photo.author,'Autora');assert.equal(calls,4);}
  finally{globalThis.fetch=original;if(before)process.env.TRAVELIA_API_CONTACT_EMAIL=before;else delete process.env.TRAVELIA_API_CONTACT_EMAIL;}
});

test('countries.dev: identifica ISO y normaliza país/ciudad sin inventar campos',async()=>{
   const data=normalizeCountry({alpha2Code:'PE',name:'Peru',capital:'Lima',languages:[{name:'Spanish',iso639_1:'es'}],
    currencies:[{code:'PEN',name:'Sol'}],population:33_000_000,latlng:[-10,-76]},'PE');
   assert.equal(data.code,'PE');assert.equal(data.currencies[0].code,'PEN');assert.equal(data.flag,'');
   assert.deepEqual(data.languageCodes,[{name:'Spanish',code:'es'}]);
  assert.deepEqual(data.coordinates,{lat:-10,lon:-76});
  assert.throws(()=>normalizeCountry({alpha2Code:'CL',name:'Chile'},'PE'),/diferente/);
  assert.deepEqual(normalizeCities([{geonameId:1,name:'Cusco',countryCode:'PE',latitude:-13.53,longitude:-71.97},
    {geonameId:2,name:'Cusco',countryCode:'BO',latitude:-13,longitude:-72},
    {geonameId:3,name:'Incierta',countryCode:'PE',latitude:100,longitude:-72}], 'PE').map(item=>item.id),[1]);
});

test('countries.dev: consulta controlada, cacheada y restringida a ISO validado',async()=>{
  const original=globalThis.fetch;let hits=0;
  globalThis.fetch=async url=>{hits++;
    return new Response(JSON.stringify(String(url).includes('/alpha/')?{alpha2Code:'CL',name:'Chile',capital:'Santiago'}:
      [{geonameId:3871336,name:'Santiago',countryCode:'CL',latitude:-33.45,longitude:-70.67}]));};
  try{
    assert.equal((await countryDetails('CL')).capital,'Santiago');
    assert.equal((await countryDetails('CL')).capital,'Santiago');
    assert.equal((await countryCities('CL','Santiago')).cities[0].name,'Santiago');
    assert.equal(hits,2);
    assert.throws(()=>countryDetails('CL/../../'),/Código/);
    assert.throws(()=>countryCities('CL','?country=PE'),/Búsqueda/);
  }finally{globalThis.fetch=original;}
});

test('Frankfurter v2: catálogo, PEN, fecha histórica, caché y validación sin cotización inventada',async()=>{
  const original=globalThis.fetch;let currencyCalls=0,rateCalls=0;
  globalThis.fetch=async url=>{
    if(String(url).endsWith('/v2/currencies')){currencyCalls++;return new Response(JSON.stringify([
      {iso_code:'PEN',type:'currency',name:'Peruvian Sol',symbol:'S/'},
      {iso_code:'USD',type:'currency',name:'United States Dollar',symbol:'$'},
      {iso_code:'EUR',type:'currency',name:'Euro',symbol:'€'},
      {iso_code:'BTC',type:'crypto',name:'Bitcoin'}]));}
    rateCalls++;return new Response(JSON.stringify({base:'USD',quote:'PEN',date:'2020-01-02',rate:3.3}));
  };
  try{
    assert.equal((await currencies()).length,3);
    assert.equal((await conversion({base:'USD',quote:'PEN',amount:'10',date:'2020-01-02'})).converted,33);
    assert.equal((await conversion({base:'USD',quote:'PEN',amount:'20',date:'2020-01-02'})).converted,66);
    assert.equal(currencyCalls,1);assert.equal(rateCalls,1);
    assert.equal((await conversion({base:'PEN',quote:'PEN',amount:10})).date,null);
    await assert.rejects(()=>conversion({base:'BTC',quote:'PEN',amount:1}),{status:400});
    await assert.rejects(()=>conversion({base:'USD',quote:'PEN',amount:1,date:'2020-02-30'}),{status:400});
    await assert.rejects(()=>conversion({base:'USD',quote:'PEN',amount:0}),{status:400});
  }finally{globalThis.fetch=original;}
});

test('Frankfurter v2: rechaza tasa sin correspondencia de par y fecha',async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async()=>new Response(JSON.stringify({base:'USD',quote:'EUR',date:'2020-01-02',rate:3.3}));
  try{await assert.rejects(()=>conversion({base:'PEN',quote:'EUR',amount:2,date:'2020-01-02'}),/incompatible/);}
  finally{globalThis.fetch=original;}
});

test('valida coordenadas para rutas externas', () => {
  assert.deepEqual(normalizeCoordinates([{ lat: -13.5319, lon: -71.9675 }, { lat: -13.1631, lon: -72.545 }]), [[-71.9675, -13.5319], [-72.545, -13.1631]]);
  assert.equal(normalizeCoordinates([{ lat: 100, lon: 0 }, { lat: 0, lon: 0 }]), null);
});

test('normaliza ciudades de OpenWeather sin inventar datos', () => {
  const tokyo = normalizeGeocodeResult({ name: 'Tokyo', local_names: { es: 'Tokio' }, country: 'JP', lat: 35.6768601, lon: 139.7638947 });
  assert.deepEqual(tokyo, { name: 'Tokio', region: 'Japón', country: 'Japón', countryCode: 'JP', lat: 35.6768601, lon: 139.7638947 });
  const bogota = normalizeGeocodeResult({ name: 'Bogota', local_names: { es: 'Bogotá, Distrito Capital' }, country: 'CO', lat: 4.7110053, lon: -74.0720857 });
  assert.equal(bogota.name, 'Bogotá');
  assert.equal(bogota.region, 'Colombia');
  assert.equal(countryDisplayName('ES'), 'España');
  assert.equal(normalizeGeocodeResult({ name: 'Sin coordenadas', country: 'ES' }), null);
});

test('la geocodificación falla de forma explícita sin clave', async () => {
  await assert.rejects(() => searchCities('Madrid'), /no está configurado/i);
});

test('traduce países al inglés y construye consultas útiles para Unsplash', () => {
  assert.equal(countryEnglishName('Perú'), 'Peru');
  assert.equal(countryEnglishName('España'), 'Spain');
  assert.equal(countryEnglishName('Japón'), 'Japan');
  assert.equal(countryEnglishName('Francia'), 'France');
  assert.equal(countryEnglishName('Colombia'), 'Colombia');
  assert.deepEqual(
    destinationPhotoQueries({ name: 'Cajamarca', region: 'Cajamarca', country: 'Perú' }),
    ['Cajamarca city Peru', 'Cajamarca Peru']
  );
  assert.deepEqual(
    destinationPhotoQueries({ name: 'Madrid', region: 'Community of Madrid', country: 'España' }),
    ['Madrid city Spain', 'Madrid Spain']
  );
  assert.deepEqual(
    destinationPhotoQueries({ name: 'Bogotá', region: 'Colombia', country: 'Colombia' }),
    ['Bogota city Colombia', 'Bogota Colombia']
  );
  assert.deepEqual(
    destinationPhotoQueries({ name: 'París', region: 'Ile-de-France', country: 'Francia' }),
    ['Paris city France', 'Paris France']
  );
  assert.deepEqual(destinationPhotoQueries({ name: '  ', region: 'Lima', country: 'Perú' }), []);
});

test('busca fotografías por ciudad y reintenta con variantes antes de usar el respaldo', async () => {
  process.env.UNSPLASH_ACCESS_KEY = 'clave-solo-para-prueba';
  const originalFetch = globalThis.fetch;
  const queries = [];
  globalThis.fetch = async url => {
    const query = new URL(url).searchParams.get('query');
    queries.push(query);
    const results = query === 'Ciudad Ficticia Peru'
      ? [{
          id: 'foto-prueba',
          urls: { regular: 'https://images.unsplash.com/foto-prueba', small: 'https://images.unsplash.com/foto-prueba-small' },
          alt_description: 'Vista de una ciudad',
          user: { name: 'Autora de Prueba', links: { html: 'https://unsplash.com/@prueba' } },
          links: { html: 'https://unsplash.com/photos/foto-prueba' }
        }]
      : [];
    return new Response(JSON.stringify({ results }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    const first = await getPhotos({ name: 'Ciudad Ficticia', region: 'Región de Prueba', country: 'Perú', limit: 4 });
    const second = await getPhotos({ name: 'Ciudad Ficticia', region: 'Región de Prueba', country: 'Perú', limit: 4 });
    assert.equal(first.source, 'unsplash');
    assert.equal(first.query, 'Ciudad Ficticia Peru');
    assert.equal(first.photos[0].author, 'Autora de Prueba');
    assert.deepEqual(queries, [
      'Ciudad Ficticia city Peru',
      'Ciudad Ficticia Peru'
    ]);
    assert.deepEqual(second.photos, first.photos);
    assert.equal(queries.length, 2);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.UNSPLASH_ACCESS_KEY;
  }
});

test('cachea los resultados de geocodificación y evita repetir consultas', async () => {
  process.env.OPENWEATHER_API_KEY = 'clave-solo-para-prueba';
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return new Response(JSON.stringify([
      { name: 'Ciudad Caché', local_names: { es: 'Ciudad Caché' }, state: 'Región de Prueba', country: 'ES', lat: 40.1, lon: -3.1 }
    ]), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    const first = await searchCities('Ciudad Caché');
    const second = await searchCities('Ciudad Caché');
    assert.equal(calls, 1);
    assert.deepEqual(second, first);
    assert.equal(first[0].country, 'España');
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.OPENWEATHER_API_KEY;
  }
});

test('usa respaldos explícitos cuando no hay claves externas', async () => {
  const route = await getRoute({ coordinates: [[-71.9675, -13.5319], [-72.545, -13.1631]], mode: 'driving' });
  const weather = await getWeather({ lat: -13.5319, lon: -71.9675 });
  const photos = await getPhotos({ query: 'Cusco Perú', limit: 4 });
  const namedPhotos = await getPhotos({ name: 'Cajamarca', region: 'Cajamarca', country: 'Perú', limit: 4 });
  assert.equal(route.source, 'unavailable');
  assert.equal(route.demo, false);
  assert.equal(route.totalKm, null);
  assert.equal(route.totalMinutes, null);
  assert.deepEqual(route.segments, []);
  assert.equal(weather.source, 'unavailable');
  assert.equal(weather.current, null);
  assert.equal(photos.source, 'fallback');
  assert.deepEqual(photos.photos, []);
  assert.equal(namedPhotos.source, 'fallback');
  assert.deepEqual(namedPhotos.photos, []);
  assert.match(namedPhotos.message, /Cajamarca/);
});

test('avión no consulta proveedores de carreteras ni inventa duración',async()=>{
 const original=globalThis.fetch;globalThis.fetch=()=>{throw new Error('No debe consultarse');};
 try {
  const route=await getRoute({mode:'flight',coordinates:[[0,0],[1,0]]});
  assert.equal(route.source,'air-direct');assert.equal(route.totalMinutes,null);
  assert.ok(Math.abs(route.totalKm-111.2)<0.1);assert.equal(route.segments[0].durationMinutes,null);
 } finally {globalThis.fetch=original;}
});

test('normaliza países y lugares turísticos de OSM sin añadir horarios ni precios',()=>{
 const place=normalizePhoton({geometry:{coordinates:[2.2945,48.8584]},properties:{name:'Eiffel Tower',countrycode:'FR',city:'Paris',osm_key:'man_made',osm_value:'tower'}});
 assert.equal(place.country,'Francia');assert.equal(place.placeType,'place');assert.equal(place.city,'Paris');assert.equal(place.provider,'photon');
 assert.equal(place.price,undefined);assert.equal(normalizePhoton({}),null);
 assert.deepEqual(destinationPhotoQueries({name:'Francia',country:'Francia',placeType:'country'}),['France']);
 assert.deepEqual(destinationPhotoQueries({name:'Eiffel Tower',country:'Francia',placeType:'place'}),['Eiffel Tower France']);
 assert.equal(tourismQuery('Torre Eiffel'),'Eiffel tower');
 assert.equal(tourismQuery('Museo del Louvre'),'Louvre museum');
 assert.equal(tourismQuery('Cusco'),'Cusco');
});

test('búsqueda mundial aplica filtro de país y reutiliza la caché',async()=>{
 const original=globalThis.fetch;let calls=0;
  globalThis.fetch=async url=>{if(String(url).includes('api.first.org'))return new Response('{}',{status:200});
   calls++;return new Response(JSON.stringify({features:[
  {geometry:{coordinates:[2,48]},properties:{name:'Lugar prueba',countrycode:'FR',osm_key:'tourism',osm_value:'attraction'}},
  {geometry:{coordinates:[3,49]},properties:{name:'Otro',countrycode:'ES',osm_key:'tourism',osm_value:'attraction'}}
 ]}),{status:200});};
 try {
  const result=await searchWorld('Lugar prueba','FR');
  assert.equal(result.places.length,1);assert.equal(result.places[0].country,'Francia');
  await searchWorld('Lugar prueba','FR');assert.equal(calls,1);
 } finally {globalThis.fetch=original;}
});

test('respuestas vacías/incompletas de clima y rutas no se presentan como reales',async()=>{
 process.env.OPENWEATHER_API_KEY='solo-prueba';process.env.OPENROUTESERVICE_API_KEY='solo-prueba';
 const original=globalThis.fetch;globalThis.fetch=async()=>new Response('{}',{status:200});
 try {
  const weather=await getWeather({lat:1,lon:2});assert.equal(weather.source,'unavailable');assert.equal(weather.current,null);
   const route=await getRoute({mode:'walking',coordinates:[[1,2],[1.1,2.1]]});assert.equal(route.source,'unavailable');assert.equal(route.totalKm,null);
 } finally {globalThis.fetch=original;delete process.env.OPENWEATHER_API_KEY;delete process.env.OPENROUTESERVICE_API_KEY;}
});

test('OpenRouteService utiliza la ruta HeiGIT vigente sin revelar la clave',async()=>{
  process.env.OPENROUTESERVICE_API_KEY='clave-solo-para-prueba';
  const original=globalThis.fetch;let called='';
  globalThis.fetch=async(url,options)=>{called=String(url);assert.equal(options.headers.Authorization,'clave-solo-para-prueba');return new Response('{}',{status:200});};
  try{
    const result=await getRoute({mode:'cycling',coordinates:[[1,1],[1.1,1.1]]});
    assert.equal(called,'https://api.heigit.org/openrouteservice/v2/directions/cycling-regular/geojson');
    assert.equal(result.source,'unavailable');assert.equal(result.totalKm,null);
  }finally{globalThis.fetch=original;delete process.env.OPENROUTESERVICE_API_KEY;}
});

test('cuota 429 produce mensaje claro y evita llamadas repetidas al proveedor',async()=>{
 process.env.UNSPLASH_ACCESS_KEY='solo-prueba';const original=globalThis.fetch;let calls=0;
 globalThis.fetch=async()=>{calls++;return new Response('{}',{status:429,headers:{'Retry-After':'60'}});};
 try {
  const photos=await getPhotos({query:'Prueba de cuota uno'});
  assert.equal(photos.source,'fallback');assert.match(photos.message,/límite/);
  await getPhotos({query:'Prueba de cuota dos'});assert.equal(calls,1);
 } finally {globalThis.fetch=original;delete process.env.UNSPLASH_ACCESS_KEY;}
});
