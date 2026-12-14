import {cache,fetchJson,isValidCoordinate} from '../integrations.js';

const username=()=>{const value=String(process.env.GEONAMES_USERNAME||'').trim();return /^[a-zA-Z0-9_.-]{2,40}$/.test(value)&&value.toLowerCase()!=='demo'?value:null;};
export const geonamesConfigured=()=>Boolean(username());
// Los límites del plan gratuito son compartidos con cualquier otra aplicación
// de la cuenta. Este presupuesto local conservador no representa cuota restante.
const calls=[];
export const geonamesActivity={requests:0,errors:0,lastSuccessAt:null};
function reserve(){
  const now=Date.now();
  while(calls.length&&calls[0]<now-60*60_000)calls.shift();
  if(calls.length>=100)throw new Error('Presupuesto local GeoNames alcanzado; intenta más tarde.');
  calls.push(now);geonamesActivity.requests++;
}
async function load(url){
  reserve();
  try{const result=await fetchJson(url);geonamesActivity.lastSuccessAt=new Date().toISOString();return result;}
  catch(error){geonamesActivity.errors++;throw error;}
}
export function normalizeGeoNames(body,iso){
  if(body?.status||!Array.isArray(body?.geonames))throw new Error('GeoNames no devolvió ciudades válidas.');
  return {total:Number.isSafeInteger(body.totalResultsCount)?body.totalResultsCount:0,
    cities:body.geonames.filter(item=>item.countryCode===iso&&item.fcl==='P'&&/^PPL[A-Z0-9]*$/.test(item.fcode||'')&&Number.isSafeInteger(item.geonameId)&&item.geonameId>0&&
      typeof item.name==='string'&&item.name.trim()&&isValidCoordinate({lat:item.lat,lon:item.lng}))
       .filter((item,index,all)=>all.findIndex(other=>other.geonameId===item.geonameId)===index)
       .slice(0,10).map(item=>({id:item.geonameId,name:item.name.trim().slice(0,120),countryCode:iso,
         lat:Number(item.lat),lon:Number(item.lng),region:typeof item.adminName1==='string'?item.adminName1.slice(0,120):null,
         population:Number.isSafeInteger(item.population)&&item.population>=0?item.population:null,
         elevation:Number.isFinite(item.srtm3)&&item.srtm3>=-500&&item.srtm3<=9000?item.srtm3:null,
         featureCode:item.fcode,adminCode:item.adminCodes1?.ISO3166_2||null,
         source:'GeoNames',sourceUrl:`https://www.geonames.org/${item.geonameId}/`}))};
}
export function geonamesCities(iso,query,page=1){
  if(!username())return Promise.resolve(null);
  if(!/^[A-Z]{2}$/.test(iso)||typeof query!=='string'||query.trim().length<2||query.length>80||
    !/^[\p{L}\p{M}\s.'’-]+$/u.test(query)||!Number.isSafeInteger(page)||page<1||page>500)
    throw new Error('Filtro GeoNames inválido.');
  const params=new URLSearchParams({country:iso,name_startsWith:query.trim(),featureClass:'P',lang:'es',
    style:'FULL',maxRows:'10',startRow:String((page-1)*10),username:username()});
  return cache(`geonames:${iso}:${query.toLowerCase()}:${page}`,24*60*60_000,async()=>({
    ...normalizeGeoNames(await load(`https://secure.geonames.org/searchJSON?${params}`),iso),consultedAt:new Date().toISOString()
  }));
}

// Verificar el ID antes de consultar zona horaria: un ID arbitrario no puede
// atribuir metadatos de otra localidad al país seleccionado.
export function geonamesCityDetails(id,iso){
  if(!username())return Promise.resolve(null);
  if(!Number.isSafeInteger(id)||id<1||!/^[A-Z]{2}$/.test(iso))throw new Error('Identificador GeoNames inválido.');
  return cache(`geonames:city:${id}:${iso}`,24*60*60_000,async()=>{
    const record=await load(`https://secure.geonames.org/getJSON?${new URLSearchParams({geonameId:String(id),username:username(),lang:'es',style:'FULL'})}`);
    const city=normalizeGeoNames({totalResultsCount:1,geonames:[record]},iso).cities[0];
    if(!city||city.id!==id)throw new Error('La localidad no coincide con el país y tipo solicitados.');
    let timezone=null;
    try{
      const result=await load(`https://secure.geonames.org/timezoneJSON?${new URLSearchParams({lat:String(city.lat),lng:String(city.lon),username:username()})}`);
      if(!result?.status&&typeof result?.timezoneId==='string'&&/^[\w+./-]{2,80}$/.test(result.timezoneId))
        timezone={id:result.timezoneId,utcOffset:Number.isFinite(result.gmtOffset)?result.gmtOffset:null,
          sunrise:typeof result.sunrise==='string'?result.sunrise:null,sunset:typeof result.sunset==='string'?result.sunset:null};
    }catch{/* El detalle geográfico puede mostrarse sin zona horaria. */}
    const names=Array.isArray(record.alternateNames)?record.alternateNames
      .filter(name=>['es','en'].includes(name?.lang)&&typeof name.name==='string'&&name.name.length<=120)
      .filter((name,index,all)=>all.findIndex(other=>other.lang===name.lang&&other.name===name.name)===index)
      .slice(0,8).map(name=>({language:name.lang,name:name.name})):[];
    return {city,timezone,alternateNames:names,consultedAt:new Date().toISOString(),license:'CC BY 4.0'};
  });
}
