// Persistencia objetivo; no sustituye al directorio ISO mundial de /api/countries.
import {prisma} from '../../config/prisma.js';
import {InputError} from '../attractions/attractions.prisma.service.js';

const id=value=>{
  if(!/^[1-9]\d*$/.test(String(value))||!Number.isSafeInteger(Number(value)))throw new InputError('ID de país inválido');
  return Number(value);
};
export async function getAll(){return prisma.country.findMany({where:{active:true},orderBy:{name:'asc'}});}
export async function getById(value){
  const country=await prisma.country.findUnique({where:{id:id(value)},include:{cities:true}});
  if(!country?.active)throw new InputError('País no encontrado',404);
  return country;
}
export async function create(input){
  const {name,isoCode,continent}=input||{};
  if(typeof name!=='string'||!name.trim()||name.length>120||typeof isoCode!=='string'||!/^[A-Z]{2,3}$/.test(isoCode)||typeof continent!=='string'||!continent.trim()||continent.length>60)
    throw new InputError('Datos de país inválidos');
  return prisma.country.create({data:{name:name.trim(),isoCode,continent:continent.trim()}});
}
export async function update(value,input){
  const country=await getById(value);
  if(!input||typeof input.name!=='string'||!input.name.trim()||input.name.length>120)throw new InputError('Nombre inválido');
  return prisma.country.update({where:{id:country.id},data:{name:input.name.trim()}});
}
export async function remove(value){
  const country=await getById(value);
  if(await prisma.city.count({where:{countryId:country.id,active:true}}))throw new InputError('País con ciudades activas',409);
  return prisma.country.update({where:{id:country.id},data:{active:false}});
}
