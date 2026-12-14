import {prisma} from '../../config/prisma.js';
import {InputError} from '../attractions/attractions.prisma.service.js';

const id=value=>{
  if(!/^[1-9]\d*$/.test(String(value))||!Number.isSafeInteger(Number(value)))throw new InputError('ID de ciudad inválido');
  return Number(value);
};
export async function getAll({countryId}={}){
  return prisma.city.findMany({where:{active:true,...(countryId===undefined?{}:{countryId:id(countryId)})},include:{country:true},orderBy:{name:'asc'}});
}
export async function getById(value){
  const city=await prisma.city.findUnique({where:{id:id(value)},include:{country:true,attractions:{where:{active:true}}}});
  if(!city?.active)throw new InputError('Ciudad no encontrada',404);
  return city;
}
export async function create(input){
  const {countryId,name,latitude,longitude}=input||{};
  if(!Number.isSafeInteger(countryId)||countryId<=0||typeof name!=='string'||!name.trim()||name.length>120)
    throw new InputError('Ciudad o país inválidos');
  if((latitude!==undefined||longitude!==undefined) &&
    (typeof latitude!=='number'||!Number.isFinite(latitude)||Math.abs(latitude)>90||typeof longitude!=='number'||!Number.isFinite(longitude)||Math.abs(longitude)>180))
    throw new InputError('Coordenadas inválidas');
  const country=await prisma.country.findFirst({where:{id:countryId,active:true}});
  if(!country)throw new InputError('País inexistente o inactivo');
  const duplicate=await prisma.city.findFirst({where:{name:name.trim(),countryId}});
  if(duplicate)throw new InputError('Ciudad ya registrada en ese país',409);
  return prisma.city.create({data:{countryId,name:name.trim(),...(latitude===undefined?{}:{latitude,longitude})},include:{country:true}});
}
export async function update(value,input){
  const city=await getById(value);
  if(!input||typeof input.name!=='string'||!input.name.trim()||input.name.length>120)throw new InputError('Nombre inválido');
  return prisma.city.update({where:{id:city.id},data:{name:input.name.trim()},include:{country:true}});
}
export async function remove(value){
  const city=await getById(value);
  if(await prisma.itineraryStop.count({where:{cityId:city.id}}) || await prisma.attraction.count({where:{cityId:city.id,active:true}}))
    throw new InputError('Ciudad referenciada por un viaje o atractivo activo',409);
  return prisma.city.update({where:{id:city.id},data:{active:false}});
}
