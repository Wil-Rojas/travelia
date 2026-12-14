import {prisma} from '../../config/prisma.js';
import {InputError} from '../attractions/attractions.prisma.service.js';

const id=value=>{
  if(!/^[1-9]\d*$/.test(String(value))||!Number.isSafeInteger(Number(value)))throw new InputError('ID inválido');
  return Number(value);
};
export async function getAll({cityId}={}){
  return prisma.dish.findMany({where:{active:true,...(cityId===undefined?{}:{cityId:id(cityId)})},include:{city:true},orderBy:{name:'asc'}});
}
export async function getById(value){
  const dish=await prisma.dish.findUnique({where:{id:id(value)},include:{city:true}});
  if(!dish?.active)throw new InputError('Plato no encontrado',404);
  return dish;
}
export async function create(input){
  const {cityId,name,description,ingredients}=input||{};
  if(!Number.isSafeInteger(cityId)||cityId<=0||typeof name!=='string'||!name.trim()||name.length>140||typeof description!=='string'||!description.trim()||description.length>65000||ingredients!==undefined&&typeof ingredients!=='string')
    throw new InputError('Datos de plato inválidos');
  if(!await prisma.city.findFirst({where:{id:cityId,active:true}}))throw new InputError('Ciudad no disponible');
  return prisma.dish.create({data:{cityId,name:name.trim(),description:description.trim(),...(ingredients===undefined?{}:{ingredients})},include:{city:true}});
}
export async function update(value,input){
  const dish=await getById(value);
  if(!input||typeof input.description!=='string'||!input.description.trim())throw new InputError('Descripción inválida');
  return prisma.dish.update({where:{id:dish.id},data:{description:input.description.trim()},include:{city:true}});
}
export async function remove(value){
  const dish=await getById(value);
  return prisma.dish.update({where:{id:dish.id},data:{active:false},include:{city:true}});
}
