import {cache,isValidCoordinate} from '../integrations.js';
import {tourismUserAgent} from './tourismContact.js';

const URL='https://overpass.private.coffee/api/interpreter';
// VK Maps autoriza expresamente proyectos públicos; no usar FOSSGIS como
// backend de un sitio consumidor de datos, contrario a su política vigente.
const FALLBACK_URL='https://maps.vk.com/osm/tools/overpass/api/interpreter';
const allowed={tourism:['museum','attraction','viewpoint','gallery','artwork','information','hotel','hostel','guest_house','camp_site','picnic_site'],
  historic:['monument','memorial','archaeological_site','castle','ruins'],
  amenity:['place_of_worship','restaurant','cafe','marketplace','arts_centre','bus_station','ferry_terminal'],
  leisure:['park','nature_reserve','recreation_ground'],
  natural:['beach','peak','waterfall','water','wood'],
  route:['hiking'],railway:['station']};
const category={tourism:'Turismo y alojamiento geolocalizado',historic:'Historia y patrimonio',amenity:'Servicios y cultura',leisure:'Naturaleza y recreación',natural:'Paisajes naturales',route:'Senderismo',railway:'Transporte'};
const clean=(v,n=120)=>typeof v==='string'?v.trim().slice(0,n):'';
export const overpassStatus={requests:0,errors:0,lastSuccessAt:null,lastProvider:null,
  instances:{'Private.coffee':{requests:0,errors:0,lastErrorAt:null,circuitOpenUntil:null},
    'VK Maps':{requests:0,errors:0,lastErrorAt:null,circuitOpenUntil:null}}};
let lastRequest=0;
let inFlight=false;
let quotaCooldownUntil=0;
const failureCount={'Private.coffee':0,'VK Maps':0};
export const overpassShouldFallback=error=>!['RATE_LIMIT','ACCESS_DENIED'].includes(error?.code);
export function filterOsmPlaces(places,kind='todos'){
  const types={
    gastronomia:['amenity=restaurant','amenity=cafe','amenity=marketplace'],
    naturaleza:['leisure=park','leisure=nature_reserve','leisure=recreation_ground','natural=beach','natural=peak','natural=waterfall','natural=water','natural=wood','route=hiking'],
    patrimonio:['historic=monument','historic=memorial','historic=archaeological_site','historic=castle','historic=ruins','tourism=museum','tourism=gallery','tourism=artwork'],
  };
  if(kind==='todos')return places;
  if(!Object.hasOwn(types,kind))throw new Error('Filtro OSM inválido.');
  return places.filter(place=>types[kind].includes(place.tag));
}
export function normalizeOsm(body,lat,lon){
  if(!Array.isArray(body?.elements))throw new Error('Respuesta Overpass incompleta.');
  const seen=new Set();
  const places=[];
  for(const entry of body.elements){
    if(!['node','way','relation'].includes(entry?.type)||!Number.isSafeInteger(entry.id)||entry.id<=0)continue;
    const tags=entry.tags||{},name=clean(tags['name:es']||tags.name,160);
    if(!name)continue;
    const kind=Object.entries(allowed).find(([key,values])=>values.includes(tags[key]));
    if(!kind)continue;
    const point=entry.type==='node'?entry:entry.center;
    if(!isValidCoordinate(point))continue;
    const pos={lat:Number(point.lat),lon:Number(point.lon)};
    const north=(pos.lat-lat)*111_000,east=(pos.lon-lon)*111_000*Math.cos(lat*Math.PI/180);
    if(Math.hypot(north,east)>1200)continue;
    const id=`${entry.type}/${entry.id}`,wikidata=/^Q[1-9]\d*$/.test(tags.wikidata||'')?tags.wikidata:null;
    if(seen.has(id))continue;
    seen.add(id);
    places.push({id,name,category:category[kind[0]],tag:`${kind[0]}=${tags[kind[0]]}`,lat:pos.lat,lon:pos.lon,
      wikidata,accessibility:clean(tags.wheelchair,40)||null,openingHours:clean(tags.opening_hours,180)||null,
      website:/^https:\/\/[^\s<>]+$/i.test(tags.website||'')?tags.website.slice(0,300):null,
      sourceUrl:`https://www.openstreetmap.org/${id}`,source:'© OpenStreetMap contributors',license:'ODbL'});
    if(places.length===50)break;
  }
  return {places,sourceUpdatedAt:/^\d{4}-\d{2}-\d{2}T/.test(body.osm3s?.timestamp_osm_base||'')?body.osm3s.timestamp_osm_base:null};
}

export function tourismPois(lat,lon){
  if(!isValidCoordinate({lat,lon})||!tourismUserAgent())return Promise.resolve({places:[],unavailable:true});
  const latitude=Number(Number(lat).toFixed(3)),longitude=Number(Number(lon).toFixed(3)),key=`overpass:${latitude.toFixed(3)}:${longitude.toFixed(3)}`;
  return cache(key,6*60*60_000,async()=>{
    if(Date.now()<quotaCooldownUntil)throw new Error('Consulta Overpass aplazada por límite del servidor.');
    if(inFlight)throw new Error('Otra consulta Overpass sigue en curso.');
    if(Date.now()-lastRequest<5_000)throw new Error('Consulta Overpass aplazada para respetar el servidor.');
    lastRequest=Date.now();
    inFlight=true;
    try{
    // Radio pequeño y límite fijo: no buscar una ciudad completa en un servidor comunitario.
    const filters=Object.entries(allowed).map(([key,values])=>`nwr["${key}"~"^(${values.join('|')})$"](around:1200,${latitude},${longitude});`).join('');
    const query=`[out:json][timeout:10];(${filters});out center 50;`;
    async function request(url,name){
      const instance=overpassStatus.instances[name];
      if(instance.circuitOpenUntil&&Date.now()<Date.parse(instance.circuitOpenUntil))
        throw Object.assign(new Error('Instancia en periodo de recuperación.'),{code:'INSTANCE_UNAVAILABLE'});
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15_000);
      try{
        overpassStatus.requests++;instance.requests++;
        const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8',
          'User-Agent':tourismUserAgent()},body:new URLSearchParams({data:query}),signal:controller.signal});
        if(response.status===429||response.status===401||response.status===403){
          const retry=Number(response.headers.get('retry-after'));
          quotaCooldownUntil=Date.now()+Math.min(900,Math.max(60,Number.isFinite(retry)&&retry>0?retry:60))*1000;
          throw Object.assign(new Error('Límite o acceso denegado por Overpass.'),
            {code:response.status===429?'RATE_LIMIT':'ACCESS_DENIED'});
        }
        // Algunos servidores responden HTTP 200 con una página HTML de error.
        if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))throw new Error('Respuesta Overpass inválida.');
        const result=normalizeOsm(await response.json(),latitude,longitude);
        failureCount[name]=0;instance.circuitOpenUntil=null;
        return result;
      }catch(error){
        overpassStatus.errors++;instance.errors++;instance.lastErrorAt=new Date().toISOString();
        if(overpassShouldFallback(error)){
          failureCount[name]++;
          instance.circuitOpenUntil=new Date(Date.now()+Math.min(300_000,30_000*2**Math.min(failureCount[name]-1,4))).toISOString();
        }
        throw error;
      }
      finally{clearTimeout(timer);}
    }
    try{
      let result,provider='Private.coffee';
      try{result=await request(URL,provider);}
      catch(error){if(!overpassShouldFallback(error))throw error;
        provider='VK Maps';result=await request(FALLBACK_URL,provider);}
      overpassStatus.lastSuccessAt=new Date().toISOString();
      overpassStatus.lastProvider=provider;
      return {...result,consultedAt:overpassStatus.lastSuccessAt,source:`OpenStreetMap / Overpass ${provider}`};
    }catch{throw new Error('Puntos turísticos temporalmente no disponibles.');}
    }finally{inFlight=false;}
  });
}
