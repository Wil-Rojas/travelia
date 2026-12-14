import {cache,invalidateCache,fetchJson,countryDisplayName} from '../integrations.js';

const ENDPOINT='https://api.first.org/data/v1/countries?limit=300';
const REGIONS={
  Africa:'África',Asia:'Asia',Europe:'Europa',Oceania:'Oceanía',
  'South America':'América del Sur','North America':'América del Norte',
  'Central America':'América Central y el Caribe','The Caribbean':'América Central y el Caribe',
  'Middle East':'Asia'
};

// FIRST identifica países y regiones, no ciudades, destinos ni atractivo alguno.
export function normalizeCountries(body){
  if(body?.status!=='OK'||!body.data||typeof body.data!=='object'||Array.isArray(body.data))
    throw new Error('Directorio de países incompleto.');
  const results=Object.entries(body.data).map(([code,item])=>{
    if(!/^[A-Z]{2}$/.test(code)||typeof item?.country!=='string'||!item.country.trim()||typeof item.region!=='string')return null;
    return {code,name:countryDisplayName(code)||item.country.trim(),continent:REGIONS[item.region]||null,
      sourceRegion:item.region,flagUrl:`https://flagcdn.com/w40/${code.toLowerCase()}.png`};
  }).filter(Boolean);
  if(results.length<200||new Set(results.map(item=>item.code)).size!==results.length)
    throw new Error('Directorio de países incompleto o duplicado.');
  return results.sort((a,b)=>a.name.localeCompare(b.name,'es'));
}

export const fetchCountries=(refresh=false)=>{
  if(refresh)invalidateCache('first:countries');
  return cache('first:countries',24*60*60_000,async()=>normalizeCountries(await fetchJson(ENDPOINT)));
};
export const countryProvider={name:'FIRST.org',endpoint:ENDPOINT};
