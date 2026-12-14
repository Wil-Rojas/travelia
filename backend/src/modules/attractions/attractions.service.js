import {moduleAvailability} from '../diagnostics/diagnostics.service.js';
import {AcademicError, parseId, getById as getCityById} from '../cities/cities.service.js';

export const availability = () => moduleAvailability('attractions');

// Datos ficticios de práctica: referencias de ciudad/categoría solo en memoria.
const attractions = [
  {id:1,id_ciudad:1,id_categoria:1,nombre:'Sacsayhuamán (ejemplo académico)',descripcion:'Referencia académica de atractivo arqueológico.',ubicacion:'Cusco, Perú',recomendaciones:'Consultar fuentes oficiales antes de visitar.',imagen_url:'',activo:true},
  {id:2,id_ciudad:2,id_categoria:1,nombre:'Machu Picchu (ejemplo académico)',descripcion:'Referencia académica de patrimonio cultural.',ubicacion:'Cusco, Perú',recomendaciones:'Consultar fuentes oficiales antes de visitar.',imagen_url:'',activo:true},
  {id:3,id_ciudad:1,id_categoria:1,nombre:'Qorikancha (ejemplo académico)',descripcion:'Referencia académica de atractivo cultural.',ubicacion:'Cusco, Perú',recomendaciones:'Consultar fuentes oficiales antes de visitar.',imagen_url:'',activo:true},
  {id:4,id_ciudad:3,id_categoria:2,nombre:'Montaña de Siete Colores (ejemplo académico)',descripcion:'Referencia académica de atractivo natural.',ubicacion:'Cusco, Perú',recomendaciones:'Consultar fuentes oficiales antes de visitar.',imagen_url:'',activo:true}
];
let nextId = 5;

function validate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new AcademicError(400, 'Datos incompletos o inválidos');
  const {id_ciudad, id_categoria, nombre, descripcion, ubicacion, recomendaciones, imagen_url, activo} = data;
  if (![id_ciudad, id_categoria].every(value => Number.isSafeInteger(value) && value > 0) ||
      ![nombre, descripcion, ubicacion].every(value => typeof value === 'string' && value.trim() && value.length <= 500) ||
      ![recomendaciones, imagen_url].every(value => typeof value === 'string' && value.length <= 1000) ||
      (activo !== undefined && activo !== true)) throw new AcademicError(400, 'Datos incompletos o inválidos');
  try { getCityById(id_ciudad); } catch (error) {
    if (error.status === 404) throw new AcademicError(400, 'La ciudad académica no existe o está desactivada');
    throw error;
  }
  return {id_ciudad, id_categoria, nombre:nombre.trim(), descripcion:descripcion.trim(), ubicacion:ubicacion.trim(), recomendaciones, imagen_url};
}

export function getAll(filters = {}) {
  const {nombre, id_ciudad, id_categoria} = filters;
  if (nombre !== undefined && (typeof nombre !== 'string' || nombre.length > 120)) throw new AcademicError(400, 'Filtro de nombre inválido');
  for (const value of [id_ciudad, id_categoria]) if (value !== undefined) parseId(value);
  return attractions.filter(item => item.activo &&
    (!nombre || item.nombre.toLocaleLowerCase('es').includes(nombre.toLocaleLowerCase('es'))) &&
    (id_ciudad === undefined || item.id_ciudad === Number(id_ciudad)) &&
    (id_categoria === undefined || item.id_categoria === Number(id_categoria))).map(item => ({...item}));
}
export function getById(id) {
  const item = attractions.find(item => item.id === parseId(id) && item.activo);
  if (!item) throw new AcademicError(404, 'Atractivo no encontrado');
  return {...item};
}
export function create(data) {
  const item = {id: nextId++, ...validate(data), activo:true};
  attractions.push(item);
  return {...item};
}
export function update(id, data) {
  const item = attractions.find(item => item.id === parseId(id) && item.activo);
  if (!item) throw new AcademicError(404, 'Atractivo no encontrado');
  Object.assign(item, validate(data));
  return {...item};
}
export function remove(id) {
  const item = attractions.find(item => item.id === parseId(id) && item.activo);
  if (!item) throw new AcademicError(404, 'Atractivo no encontrado');
  item.activo = false;
  return {...item};
}
