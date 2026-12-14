// Servicio preparado para el esquema objetivo, NO montado hasta la migración autorizada.
import { prisma } from '../../config/prisma.js';

export class InputError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
const include = {city:{include:{country:true}},category:true};
const id = value => {
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) throw new InputError('Identificador inválido');
  return Number(value);
};
const field = (data, english, spanish) => data[english] ?? data[spanish];
function payload(input, partial = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new InputError('Datos inválidos');
  const allowed = new Set(['cityId','categoryId','name','description','location','recommendations','imageUrl','id_ciudad','id_categoria','nombre','descripcion','ubicacion','recomendaciones','imagen_url']);
  if (Object.keys(input).some(key => !allowed.has(key))) throw new InputError('Campo no permitido');
  const result = {};
  for (const [en,es] of [['cityId','id_ciudad'],['categoryId','id_categoria']]) {
    const value = field(input,en,es);
    if (value === undefined) { if (!partial) throw new InputError(`${en} obligatorio`); continue; }
    if (!Number.isSafeInteger(value)) throw new InputError(`${en} debe ser un entero`);
    result[en] = id(value);
  }
  for (const [en,es,max,required] of [
    ['name','nombre',160,true],['description','descripcion',65000,true],
    ['location','ubicacion',255,true],['recommendations','recomendaciones',65000,false],
    ['imageUrl','imagen_url',500,false]
  ]) {
    const value = field(input,en,es);
    if (value === undefined) { if (required && !partial) throw new InputError(`${en} obligatorio`); continue; }
    if (value !== null && (typeof value !== 'string' || value.length > max || (required && !value.trim()))) throw new InputError(`${en} inválido`);
    result[en] = value?.trim() ?? null;
  }
  if (partial && !Object.keys(result).length) throw new InputError('Ningún campo para actualizar');
  return result;
}
async function references(data) {
  if (data.cityId !== undefined && !await prisma.city.findFirst({where:{id:data.cityId,active:true}})) throw new InputError('Ciudad inexistente o inactiva');
  if (data.categoryId !== undefined && !await prisma.category.findFirst({where:{id:data.categoryId,active:true}})) throw new InputError('Categoría inexistente o inactiva');
}
export async function getAll(filters = {}) {
  const where = {active:true,city:{active:true,country:{active:true}},category:{active:true}};
  const name = filters.name ?? filters.nombre;
  if (name !== undefined) {
    if (typeof name !== 'string' || name.length > 160) throw new InputError('Filtro inválido');
    where.name = {contains:name};
  }
  for (const [key,alias] of [['cityId','id_ciudad'],['categoryId','id_categoria']]) {
    if (filters[key] !== undefined || filters[alias] !== undefined) where[key] = id(filters[key] ?? filters[alias]);
  }
  return prisma.attraction.findMany({where,include,orderBy:{id:'asc'}});
}
export async function getById(value) {
  const result = await prisma.attraction.findUnique({where:{id:id(value)},include});
  if (!result?.active||!result.city?.active||!result.city?.country?.active||!result.category?.active) throw new InputError('Atractivo no encontrado',404);
  return result;
}
export async function create(input) {
  const data = payload(input);
  await references(data);
  return prisma.attraction.create({data,include});
}
export async function update(value,input) {
  const key = id(value);
  await getById(key);
  const data = payload(input,true);
  await references(data);
  return prisma.attraction.update({where:{id:key},data,include});
}
export async function remove(value) {
  const key = id(value);
  await getById(key);
  return prisma.attraction.update({where:{id:key},data:{active:false},include});
}
