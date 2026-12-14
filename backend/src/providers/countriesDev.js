import {cache,fetchJson,isValidCoordinate} from '../integrations.js';

const ROOT='https://countries.dev';
const DAY=24*60*60_000;
const activity={requests:0,errors:0,lastSuccessAt:null,lastErrorAt:null};
export const countryProviderActivity=()=>({...activity}); // Contadores de este proceso; no son métricas históricas.
async function load(url){
  activity.requests++;
  try{const body=await fetchJson(url);activity.lastSuccessAt=new Date().toISOString();return body;}
  catch(error){activity.errors++;activity.lastErrorAt=new Date().toISOString();throw error;}
}
const text=(value,max=120)=>typeof value==='string'?value.trim().slice(0,max):'';
const code=value=>typeof value==='string'&&/^[A-Z]{2}$/.test(value)?value:null;
const strings=(items,max=10)=>Array.isArray(items)?items.map(item=>text(item,80)).filter(Boolean).slice(0,max):[];

export function normalizeCountry(body,expected){
  if(!body||code(body.alpha2Code)!==expected||!text(body.name))throw new Error('El proveedor devolvió un país diferente al solicitado.');
  const point=Array.isArray(body.latlng)&&body.latlng.length===2?{lat:body.latlng[0],lon:body.latlng[1]}:null;
  return {code:expected,name:text(body.name),capital:text(body.capital),flag:text(body.flag,8),
     languages:Array.isArray(body.languages)?body.languages.map(item=>text(item?.name)).filter(Boolean).slice(0,15):[],
     languageCodes:Array.isArray(body.languages)?body.languages.slice(0,15).map(item=>({
       name:text(item?.name),code:/^[a-z]{2,3}$/i.test(item?.iso639_1||'')?item.iso639_1.toLowerCase():null
     })).filter(item=>item.name):[],
    currencies:Array.isArray(body.currencies)?body.currencies.filter(item=>/^[A-Z]{3}$/.test(item?.code||''))
      .slice(0,10).map(item=>({code:item.code,name:text(item.name),symbol:text(item.symbol,12)})):[],
    timezones:strings(body.timezones,30),population:Number.isSafeInteger(body.population)&&body.population>=0?body.population:null,
    coordinates:point&&isValidCoordinate(point)?{lat:Number(point.lat),lon:Number(point.lon)}:null,
    source:'countries.dev / GeoNames',license:'CC BY 4.0',sourceUrl:`${ROOT}/alpha/${expected}`};
}

export function normalizeCities(body,expected){
  if(!Array.isArray(body))throw new Error('El proveedor no devolvió una lista de ciudades.');
  return body.filter(item=>code(item?.countryCode)===expected&&Number.isSafeInteger(item.geonameId)&&item.geonameId>0&&
    text(item.name)&&isValidCoordinate({lat:item.latitude,lon:item.longitude}))
    .slice(0,10).map(item=>({id:item.geonameId,name:text(item.name),countryCode:expected,
      lat:Number(item.latitude),lon:Number(item.longitude),
      population:Number.isSafeInteger(item.population)&&item.population>=0?item.population:null,
      timezone:text(item.timezone,60),source:'countries.dev / GeoNames',sourceUrl:`${ROOT}/cities/${item.geonameId}`}));
}

export function countryDetails(iso){
  if(!code(iso))throw new Error('Código de país no válido.');
  return cache(`countries-dev:${iso}`,DAY,async()=>({...normalizeCountry(await load(`${ROOT}/alpha/${iso}`),iso),consultedAt:new Date().toISOString()}));
}

export function countryCities(iso,query=''){
  if(!code(iso)||typeof query!=='string'||query.length>80||query&&!/^[\p{L}\p{M}\s.'’-]+$/u.test(query))throw new Error('Búsqueda de ciudades no válida.');
  if(query&&query.trim().length<2)return Promise.resolve({cities:[],consultedAt:null});
  const q=query.trim();
  const params=new URLSearchParams({country:iso,limit:'10',...(q?{q}:{})});
  return cache(`countries-dev:cities:${iso}:${q.toLocaleLowerCase()}`,DAY,async()=>({
    cities:normalizeCities(await load(`${ROOT}/cities?${params}`),iso),consultedAt:new Date().toISOString()
  }));
}
