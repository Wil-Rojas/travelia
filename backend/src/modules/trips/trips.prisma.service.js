import {prisma} from '../../config/prisma.js';
import {InputError} from '../attractions/attractions.prisma.service.js';

const id=value=>{
  if(!/^[1-9]\d*$/.test(String(value))||!Number.isSafeInteger(Number(value)))throw new InputError('Identificador inválido');
  return Number(value);
};
const include={itineraryStops:{orderBy:{order:'asc'},include:{city:true,attraction:true}}};
export async function getAll(userId){return prisma.trip.findMany({where:{userId:id(userId)},include,orderBy:{updatedAt:'desc'}});}
export async function getById(value,userId){
  const trip=await prisma.trip.findFirst({where:{id:id(value),userId:id(userId)},include});
  if(!trip)throw new InputError('Viaje no encontrado para el propietario',404);
  return trip;
}
function validate(input){
  if(!input||typeof input.name!=='string'||input.name.trim().length<3||input.name.length>160||!Array.isArray(input.stops)||input.stops.length>10)
    throw new InputError('Datos del viaje inválidos');
  if(!input.stops.every(stop=>Number.isSafeInteger(stop.cityId)&&stop.cityId>0&&
    (stop.attractionId===undefined||stop.attractionId===null||Number.isSafeInteger(stop.attractionId)&&stop.attractionId>0)))
    throw new InputError('Paradas inválidas');
  return {name:input.name.trim(),stops:input.stops};
}
async function verifyStops(tx,stops){
  for(const stop of stops){
    if(!await tx.city.findFirst({where:{id:stop.cityId,active:true}}))throw new InputError('Ciudad de parada inexistente');
    if(stop.attractionId!=null && !await tx.attraction.findFirst({where:{id:stop.attractionId,cityId:stop.cityId,active:true}}))
      throw new InputError('Atractivo inexistente o de otra ciudad');
  }
}
export async function create(input,userId){
  const data=validate(input),owner=id(userId);
  return prisma.$transaction(async tx=>{
    if(!await tx.user.findFirst({where:{id:owner,active:true}}))throw new InputError('Cuenta inactiva o inexistente',403);
    await verifyStops(tx,data.stops);
    return tx.trip.create({data:{userId:owner,name:data.name,
      itineraryStops:{create:data.stops.map((stop,order)=>({cityId:stop.cityId,
        ...(stop.attractionId==null?{}:{attractionId:stop.attractionId}),order}))}},include});
  });
}
export async function update(value,input,userId){
  const trip=await getById(value,userId),data=validate(input);
  return prisma.$transaction(async tx=>{
    await verifyStops(tx,data.stops);
    await tx.itineraryStop.deleteMany({where:{tripId:trip.id}});
    return tx.trip.update({where:{id:trip.id},data:{name:data.name,
      itineraryStops:{create:data.stops.map((stop,order)=>({cityId:stop.cityId,
        ...(stop.attractionId==null?{}:{attractionId:stop.attractionId}),order}))}},include});
  });
}
