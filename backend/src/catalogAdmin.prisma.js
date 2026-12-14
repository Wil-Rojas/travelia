import {prisma} from './config/prisma.js';
import {fetchCountries,countryProvider} from './providers/firstCountries.js';
import {searchWorld} from './places.js';
import {ensureExternalCity} from './database.prisma.js';
import {countryProviderActivity} from './providers/countriesDev.js';
import {overpassStatus} from './providers/overpass.js';
import {wikimediaStatus} from './providers/wikimedia.js';
import {tourismUserAgent} from './providers/tourismContact.js';
import {geonamesConfigured,geonamesActivity} from './providers/geonames.js';

let lastError=null;
let cityLastError=null;
const id=value=>/^[1-9]\d*$/.test(String(value))&&Number.isSafeInteger(Number(value))?Number(value):null;
const stamp=date=>date?.toISOString()||null;

export async function catalogStatus(){
   const [countries,cities,attractions,categories,experiences,dishes,weather,trips,itineraries,favorites,verifiedCityIdentities,latest,latestCity,latestWeather,cityImages,attractionImages]=await Promise.all([
    prisma.country.count(),prisma.city.count(),prisma.attraction.count(),prisma.category.count(),
     prisma.experience.count(),prisma.dish.count(),prisma.weather.count(),prisma.trip.count(),prisma.itineraryStop.count(),prisma.favorite.count(),prisma.cityGeoIdentity.count(),
    prisma.country.findFirst({where:{provider:'first'},orderBy:{lastSyncedAt:'desc'},select:{lastSyncedAt:true}}),
    prisma.city.findFirst({where:{provider:{not:'catalog'}},orderBy:{updatedAt:'desc'},select:{updatedAt:true}}),
     prisma.weather.findFirst({orderBy:{updatedAt:'desc'},select:{updatedAt:true}}),
     prisma.city.count({where:{imageUrl:{not:null}}}),prisma.attraction.count({where:{imageUrl:{not:null}}})
  ]);
   return {counts:{countries,cities,attractions,categories,experiences,dishes,weather,trips,itineraries,favorites,verifiedCityIdentities,
     recordsWithImageUrl:cityImages+attractionImages},
    integrations:{countries:{provider:countryProvider.name,lastSync:stamp(latest?.lastSyncedAt),lastError},
      cities:{provider:'Photon / OpenStreetMap; OpenWeather Geocoding opcional',lastSync:stamp(latestCity?.updatedAt),lastError:cityLastError},
      weather:{provider:'OpenWeather',configured:Boolean(process.env.OPENWEATHER_API_KEY),lastSync:stamp(latestWeather?.updatedAt)},
      routes:{provider:'OpenRouteService',configured:Boolean(process.env.OPENROUTESERVICE_API_KEY)},
       photos:{provider:'Unsplash',configured:Boolean(process.env.UNSPLASH_ACCESS_KEY)},
        countryInfo:{provider:'countries.dev / GeoNames (CC BY 4.0)',readOnly:true,
          requests:countryProviderActivity().requests,errors:countryProviderActivity().errors,
          lastSync:countryProviderActivity().lastSuccessAt,lastErrorAt:countryProviderActivity().lastErrorAt},
        geonames:{provider:'GeoNames directo (CC BY 4.0)',configured:geonamesConfigured(),readOnly:true,
          requests:geonamesActivity.requests,errors:geonamesActivity.errors,lastSync:geonamesActivity.lastSuccessAt,
          scope:'proceso actual; no representa cuota restante'},
        osmPois:{provider:'OpenStreetMap / Overpass Private.coffee (ODbL)',readOnly:true,
          configured:Boolean(tourismUserAgent()),requests:overpassStatus.requests,errors:overpassStatus.errors,
          lastSync:overpassStatus.lastSuccessAt,lastProvider:overpassStatus.lastProvider,
          alternatives:'VK Maps; uso público autorizado según documentación OSM',instances:overpassStatus.instances,
          scope:'intentos HTTP por proceso e instancia; no representa cuota restante'},
        wikimedia:{provider:'Wikipedia / Wikidata / Commons (según licencia por archivo)',readOnly:true,
          configured:Boolean(tourismUserAgent()),requests:wikimediaStatus.httpRequests,errors:wikimediaStatus.errors,
          scope:'solicitudes HTTP iniciadas en este proceso, no cuota restante',lastSync:wikimediaStatus.lastSuccessAt}}};
}

export async function syncCountries(){
  let directory;
  try{directory=await fetchCountries(true);}catch(error){lastError='No se pudo consultar FIRST.org; no se alteraron registros.';throw error;}
  const now=new Date();
  // Solo altas: nombre, visibilidad y demás ediciones administrativas existentes se preservan.
  const created=await prisma.country.createMany({data:directory.map(item=>({name:item.name.slice(0,120),isoCode:item.code,
    continent:item.continent||'No especificado',provider:'first',lastSyncedAt:now})),skipDuplicates:true});
  await prisma.country.updateMany({where:{provider:'first'},data:{lastSyncedAt:now}});
  lastError=null;
  return {source:countryProvider.name,received:directory.length,created:created.count,updatedAt:stamp(now)};
}

export async function listCatalog(type,page=1,{search='',visibility='all',country='',region=''}={}){
  const model={countries:prisma.country,cities:prisma.city,attractions:prisma.attraction,
    categories:prisma.category,experiences:prisma.experience,dishes:prisma.dish,weather:prisma.weather}[type];
  if(!model)throw new Error('Tipo de catálogo inválido.');
  const field=type==='experiences'?'title':type==='weather'?'condition':'name';
  const where={};
  if(search)where.OR=type==='countries'?[{name:{contains:search}},{isoCode:{contains:search}}]:[{[field]:{contains:search}}];
  if(visibility!=='all'&&type!=='weather')where.active=visibility==='visible';
  if(region&&type==='countries')where.continent=region;
  if(country){
    if(type==='cities')where.country={isoCode:country};
    if(['attractions','experiences','dishes','weather'].includes(type))where.city={country:{isoCode:country}};
  }
  const include=type==='cities'?{country:true}:['attractions','experiences','dishes','weather'].includes(type)?{city:{include:{country:true}}}:null;
  const [total,items]=await Promise.all([model.count({where}),model.findMany({where,orderBy:{id:'asc'},skip:(page-1)*20,take:20,
    ...(include?{include}:{})})]);
  return {items,total,page,pageSize:20};
}

export async function setCatalogVisibility(type,value,active){
  const model={countries:prisma.country,cities:prisma.city,attractions:prisma.attraction,
    categories:prisma.category,experiences:prisma.experience,dishes:prisma.dish}[type];
  const key=id(value);
  if(!model||!key)return null;
  const result=await model.updateMany({where:{id:key},data:{active}});
  return result.count?{id:key,active}:null;
}

export async function syncCities({search,countryCode}){
  try{
    const country=await prisma.country.findUnique({where:{isoCode:countryCode}});
    if(!country?.active)throw new Error('Sincroniza primero el país y confirma que esté activo.');
    const {places,message}=await searchWorld(search,countryCode);
    if(message&&!places.length)throw new Error('El geocodificador no respondió; no se alteraron ciudades.');
    let created=0,skippedHidden=0;
    const candidates=places.filter(item=>item.placeType==='city'&&item.countryCode===countryCode);
    for(const place of candidates){
      const before=await prisma.city.count({where:{countryId:country.id}});
      try{await ensureExternalCity(place);}
      catch(error){if(error.code==='PLACE_HIDDEN'){skippedHidden++;continue;}throw error;}
      const after=await prisma.city.count({where:{countryId:country.id}});
      created+=after-before;
    }
    cityLastError=null;
    return {source:[...new Set(candidates.map(place=>place.provider==='openweather'?'OpenWeather Geocoding':'Photon / OpenStreetMap'))].join(' + ')||'Sin ciudades verificadas',received:candidates.length,created,skippedHidden,
      updatedAt:new Date().toISOString(),...(message?{message}:{})};
  }catch(error){cityLastError='No se pudo completar la sincronización de ciudades; revisa el país y la disponibilidad de los geocodificadores.';throw error;}
}
