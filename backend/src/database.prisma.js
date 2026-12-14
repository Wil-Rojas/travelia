// Adaptador Prisma del contrato HTTP existente sobre travelia_bd o temporal.
import 'dotenv/config';
import {createHash} from 'node:crypto';
import {prisma,closePrisma} from './config/prisma.js';
import {countryDisplayName} from './integrations.js';

if(!(process.env.TRAVELIA_PRISMA_CUTOVER_APPROVED==='travelia_bd'&&process.env.DB_NAME==='travelia_bd')&&
   (!/^travelia_test_[a-f0-9]+$/.test(process.env.DB_NAME||'') || process.env.NODE_ENV==='production'))
  throw new Error('database.prisma.js requiere una temporal de ensayo o un corte definitivo expresamente autorizado.');
const numeric=value=>/^[1-9]\d*$/.test(String(value))&&Number.isSafeInteger(Number(value))?Number(value):null;
const iso=date=>date?new Date(date).toISOString().slice(0,10):null;
const plain=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const json=value=>{try{return JSON.parse(value||'[]');}catch{return [];}};
const categoryFor=place=>place.category?.name || (place.placeType==='country'?'País':'Ciudad');
function formatCity(city){
  const country=city.country;
  return {id:city.externalKey||`c-${city.id}`,name:city.name,region:city.region||country.name,country:country.name,
    country_code:country.isoCode,lat:city.latitude==null?null:Number(city.latitude),lon:city.longitude==null?null:Number(city.longitude),
    category:'Ciudad',description:city.description||'',duration:city.duration||'Por definir',altitude:city.altitudeLabel||null,
    highlights:json(city.highlightsJson),photo_url:city.imageUrl||'',featured:Boolean(city.featured),provider:city.provider,
    place_type:city.placeType,city:city.name,external:city.provider!=='catalog',id_ciudad:city.id};
}
function formatAttraction(attraction){
  const city=attraction.city,country=city.country;
  return {id:attraction.externalKey||`a-${attraction.id}`,name:attraction.name,region:city.region||city.name,country:country.name,
    country_code:country.isoCode,lat:attraction.latitude==null?null:Number(attraction.latitude),
    lon:attraction.longitude==null?null:Number(attraction.longitude),category:categoryFor(attraction),
    description:attraction.description,duration:attraction.duration||'Por definir',altitude:null,
    highlights:json(attraction.highlightsJson),photo_url:attraction.imageUrl||'',featured:Boolean(attraction.featured),
    provider:attraction.provider,place_type:attraction.placeType,city:city.name,external:attraction.provider!=='catalog',
    id_ciudad:city.id,id_atractivo:attraction.id};
}
const validCoordinate=value=>value!=null&&String(value).trim()!==''&&Number.isFinite(Number(value));
export function externalDestinationId(city){
  const slug=value=>plain(value).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  const identity=[String(city.countryCode).toUpperCase(),slug(city.name),Number(city.lat).toFixed(4),Number(city.lon).toFixed(4),...(city.provider==='photon'?[city.placeType||'place']:[])].join(':');
  return `${city.provider==='photon'?'geo':'ow'}-${slug(city.name).slice(0,32)||'ciudad'}-${createHash('sha1').update(identity).digest('hex').slice(0,10)}`;
}
export async function getDestination(value){
  const key=String(value||'');
  const city=await prisma.city.findFirst({where:key.startsWith('c-')&&numeric(key.slice(2))?{id:numeric(key.slice(2))}:{externalKey:key},include:{country:true}});
  if(city?.active&&city.country.active)return formatCity(city);
  const attraction=await prisma.attraction.findFirst({where:key.startsWith('a-')&&numeric(key.slice(2))?{id:numeric(key.slice(2))}:{externalKey:key},
    include:{city:{include:{country:true}},category:true}});
  return attraction?.active&&attraction.city.active&&attraction.city.country.active?formatAttraction(attraction):null;
}
export async function getDestinations({q='',category='',country='',city='',includeExternal=false}={}){
  const [cities,attractions]=await Promise.all([
    prisma.city.findMany({where:{active:true,country:{active:true},...(includeExternal?{}:{provider:'catalog'})},include:{country:true}}),
    prisma.attraction.findMany({where:{active:true,category:{active:true},city:{active:true,country:{active:true}},...(includeExternal?{}:{provider:'catalog'})},include:{city:{include:{country:true}},category:true}})
  ]);
  return [...cities.map(formatCity),...attractions.filter(item=>item.city.active).map(formatAttraction)]
    .filter(item=>(!q||[item.name,item.city,item.region,item.country,item.description].some(text=>plain(text).includes(plain(q))))&&
      (!category||category==='Todos'||item.category===category)&&(!country||country==='Todos'||item.country===country)&&
      (!city||city==='Todos'||[item.city,item.name,item.region].includes(city)))
    .sort((a,b)=>Number(b.featured)-Number(a.featured)||a.name.localeCompare(b.name,'es'));
}
export async function ensureExternalCity(place){
  if(!place||!/^[A-Z]{2}$/.test(String(place.countryCode||''))||!place.name||!validCoordinate(place.lat)||!validCoordinate(place.lon)||
    Math.abs(Number(place.lat))>90||Math.abs(Number(place.lon))>180)throw new Error('Lugar externo sin datos verificables.');
  const key=externalDestinationId(place);
  const existing=await getDestination(key);
  if(existing)return existing;
  const countryName=countryDisplayName(place.countryCode);
  const country=await prisma.country.upsert({where:{isoCode:place.countryCode},update:{},create:{name:countryName,
    isoCode:place.countryCode,continent:'No especificado'}});
  if(!country.active){const error=new Error('País no visible.');error.code='PLACE_HIDDEN';throw error;}
  const provider=place.provider==='photon'?'photon':'openweather';
  if(place.placeType==='city'||place.placeType==='country'){
    const same=await prisma.city.findMany({where:{countryId:country.id,name:{contains:String(place.name).slice(0,120)}}});
    const nearby=same.find(item=>plain(item.name)===plain(place.name)&&validCoordinate(item.latitude)&&validCoordinate(item.longitude)
      &&Math.abs(Number(item.latitude)-Number(place.lat))<0.02&&Math.abs(Number(item.longitude)-Number(place.lon))<0.02);
    if(same.some(item=>plain(item.name)===plain(place.name)&&!item.active)){
      const error=new Error('Ciudad no visible.');error.code='PLACE_HIDDEN';throw error;
    }
    if(nearby){
      if(!nearby.active){const error=new Error('Ciudad no visible.');error.code='PLACE_HIDDEN';throw error;}
      return getDestination(nearby.externalKey||`c-${nearby.id}`);
    }
    await prisma.city.create({data:{countryId:country.id,name:String(place.name).slice(0,120),region:String(place.region||countryName).slice(0,120),
      latitude:Number(place.lat),longitude:Number(place.lon),externalKey:key,provider,placeType:place.placeType}}).catch(async error=>{
        if(error.code!=='P2002')throw error;
      });
  } else {
    // No inventar una ciudad a partir de una provincia o un país: Photon debe
    // indicar expresamente la localidad del atractivo.
    const cityName=String(place.city||'').trim().slice(0,120);
    if(!cityName){const error=new Error('El proveedor no identificó la ciudad del atractivo.');error.code='PLACE_NO_CITY';throw error;}
    let city=await prisma.city.findFirst({where:{countryId:country.id,name:cityName}});
    if(city&&!city.active){const error=new Error('Ciudad no visible.');error.code='PLACE_HIDDEN';throw error;}
    if(!city)city=await prisma.city.create({data:{countryId:country.id,name:cityName,region:String(place.region||countryName).slice(0,120),
      provider,placeType:'city'}});
    const name=['Cultura','Naturaleza','Historia','Aventura','Gastronomía'].includes(place.category)?place.category:'Lugar turístico';
    const slug=plain(name).replace(/[^a-z0-9]+/g,'-');
    const category=await prisma.category.upsert({where:{slug},update:{},create:{name,slug}});
    await prisma.attraction.create({data:{cityId:city.id,categoryId:category.id,name:String(place.name).slice(0,160),
      description:`Lugar identificado mediante ${provider==='photon'?'Photon / OpenStreetMap':'OpenWeather Geocoding'}. No incluye horarios, precios ni información turística verificada.`,
      location:`${cityName}, ${countryName}`,latitude:Number(place.lat),longitude:Number(place.lon),externalKey:key,
      provider,placeType:place.placeType||'place'}}).catch(async error=>{if(error.code!=='P2002')throw error;});
  }
  return getDestination(key);
}

function userDto(u){return u?{id:String(u.id),name:[u.firstName,u.lastName].filter(Boolean).join(' '),email:u.email,
  password_hash:u.passwordHash,role:u.role==='ADMINISTRADOR'?'admin':'user',is_active:Number(u.active),
  auth_version:u.authVersion,created_at:u.createdAt.toISOString()}:null;}
export async function findUserByEmail(email){return userDto(await prisma.user.findUnique({where:{email}}));}
export async function findUserById(value){return numeric(value)?userDto(await prisma.user.findUnique({where:{id:numeric(value)}})):null;}
export async function createUser({name,email,passwordHash}){
  const words=name.trim().split(/\s+/);const firstName=words.shift().slice(0,100),lastName=words.join(' ').slice(0,100);
  return userDto(await prisma.user.create({data:{firstName,lastName,email,passwordHash,role:'VIAJERO'}}));
}
export async function storePasswordReset(userId,hash,expiresAt){
  return prisma.$transaction(async tx=>{
    const user=await tx.user.findUnique({where:{id:numeric(userId)}});
    if(!user?.active)return false;
    await tx.passwordResetToken.updateMany({where:{userId:user.id,usedAt:null},data:{usedAt:new Date()}});
    await tx.passwordResetToken.create({data:{userId:user.id,tokenHash:hash,expiresAt:new Date(expiresAt)}});
    return true;
  });
}
export async function discardPasswordReset(hash){
  await prisma.passwordResetToken.updateMany({where:{tokenHash:hash,usedAt:null},data:{usedAt:new Date()}});
}
export async function consumePasswordReset(hash,passwordHash){
  return prisma.$transaction(async tx=>{
    const token=await tx.passwordResetToken.findUnique({where:{tokenHash:hash}});
    if(!token)return false;
    const user=await tx.user.findUnique({where:{id:token.userId}});
    if(!user?.active)return false;
    const changed=await tx.passwordResetToken.updateMany({where:{id:token.id,usedAt:null,expiresAt:{gt:new Date()}},data:{usedAt:new Date()}});
    if(!changed.count)return false;
    await tx.user.update({where:{id:user.id},data:{passwordHash,authVersion:{increment:1}}});
    await tx.passwordResetToken.updateMany({where:{userId:user.id,usedAt:null},data:{usedAt:new Date()}});
    return true;
  });
}

function tripDto(trip){
  const stops=trip.itineraryStops.map(stop=>{
    const dest=stop.attraction?formatAttraction({...stop.attraction,city:{...stop.city,country:stop.city.country},
      category:stop.attraction.category}):formatCity(stop.city);
    return {id:String(stop.id),destination_id:dest.id,position:stop.order,visit_date:iso(stop.visitDate),
      duration_min:stop.durationMin,notes:stop.notes,name:dest.name,region:dest.region,country:dest.country,
      lat:dest.lat,lon:dest.lon,photo_url:dest.photo_url,category:dest.category};
  });
  return {id:String(trip.id),user_id:String(trip.userId),title:trip.name,start_date:iso(trip.startDate),
    end_date:iso(trip.endDate),transport_mode:trip.transportMode,status:trip.status.toLowerCase(),
    created_at:trip.createdAt.toISOString(),updated_at:trip.updatedAt.toISOString(),
    route_source:trip.routeSource,route_geometry:trip.routeGeometryJson?JSON.parse(trip.routeGeometryJson):null,
    route_total_km:trip.routeTotalKm==null?null:Number(trip.routeTotalKm),route_total_minutes:trip.routeTotalMinutes,
    stops,segments:trip.segments.map(segment=>({id:String(segment.id),trip_id:String(segment.tripId),
      origin_stop_id:String(segment.originStopId),destination_stop_id:String(segment.destinationStopId),position:segment.order,
      transport_mode:segment.transportMode,estimated_distance_km:segment.estimatedDistanceKm==null?null:Number(segment.estimatedDistanceKm),
      estimated_minutes:segment.estimatedMinutes,is_demo:Number(segment.isDemo)}))};
}
const tripInclude={itineraryStops:{orderBy:{order:'asc'},include:{city:{include:{country:true}},attraction:{include:{category:true}}}},segments:{orderBy:{order:'asc'}}};
export async function readTrip(value,userId){
  const tripId=numeric(value),owner=numeric(userId);
  if(!tripId||!owner)return null;
  const trip=await prisma.trip.findFirst({where:{id:tripId,userId:owner},include:tripInclude});
  return trip?tripDto(trip):null;
}
export async function listTrips(userId){
  if(!numeric(userId))return [];
  const trips=await prisma.trip.findMany({where:{userId:numeric(userId)},include:tripInclude,orderBy:{updatedAt:'desc'}});
  return trips.map(tripDto);
}
export async function writeTrip({id,userId,title,startDate,endDate,mode,stops,route=null}){
  const owner=numeric(userId),existing=id?numeric(id):null;
  if(!owner||id&&!existing)throw new Error('Identificador de viaje inválido.');
  const destinations=await Promise.all(stops.map(stop=>getDestination(stop.destination_id)));
  if(destinations.some(item=>!item))throw new Error('Parada no disponible.');
  const tripId=await prisma.$transaction(async tx=>{
    let current;
    const data={name:title,userId:owner,startDate:new Date(`${startDate}T00:00:00Z`),endDate:new Date(`${endDate}T00:00:00Z`),
      transportMode:mode,routeSource:route?.source||'unavailable',routeGeometryJson:Array.isArray(route?.geometry)?JSON.stringify(route.geometry):null,
      routeTotalKm:route?.totalKm??null,routeTotalMinutes:route?.totalMinutes??null,routeCalculatedAt:new Date()};
    if(existing){
      const found=await tx.trip.findFirst({where:{id:existing,userId:owner}});
      if(!found)throw new Error('Viaje de otro propietario.');
      await tx.tripSegment.deleteMany({where:{tripId:existing}});
      await tx.itineraryStop.deleteMany({where:{tripId:existing}});
      current=await tx.trip.update({where:{id:existing},data});
    }else current=await tx.trip.create({data});
    const ids=[];
    for(let i=0;i<stops.length;i++){
      const stop=stops[i],destination=destinations[i];
      const created=await tx.itineraryStop.create({data:{tripId:current.id,cityId:destination.id_ciudad,
        ...(destination.id_atractivo?{attractionId:destination.id_atractivo}:{}),order:i,
        visitDate:new Date(`${stop.visit_date||startDate}T00:00:00Z`),durationMin:Number(stop.duration_min)||120,
        notes:String(stop.notes||'').slice(0,500)}});
      ids.push(created.id);
    }
    for(let i=0;i<ids.length-1;i++){
      const segment=route?.segments?.[i],distance=segment?.distanceKm,minutes=segment?.durationMinutes;
       await tx.tripSegment.create({data:{tripId:current.id,originStopId:ids[i],destinationStopId:ids[i+1],order:i,
         transportMode:mode,estimatedDistanceKm:Number.isFinite(distance)?distance:null,
         estimatedMinutes:mode==='flight'?null:Number.isFinite(minutes)?Math.round(minutes):null,
         isDemo:Boolean(segment?.demo??route?.demo)}});
    }
    return current.id;
  });
  return readTrip(tripId,owner);
}
export async function removeTrip(value,userId){
  if(!numeric(value)||!numeric(userId))return 0;
  return (await prisma.trip.deleteMany({where:{id:numeric(value),userId:numeric(userId)}})).count;
}
export const closeDatabase=closePrisma;
