import {moduleAvailability} from '../diagnostics/diagnostics.service.js';
import {getAll as getAttractions} from '../attractions/attractions.service.js';

export const availability = () => moduleAvailability('cities');

// Referencias académicas locales: no representan el catálogo territorial real.
const cities = [
  {id: 1, nombre: 'Cusco (ejemplo académico)', activo: true},
  {id: 2, nombre: 'Urubamba (ejemplo académico)', activo: true},
  {id: 3, nombre: 'Pitumarca (ejemplo académico)', activo: true}
];
let nextId = 4;

export class AcademicError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function parseId(value) {
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value)))
    throw new AcademicError(400, 'Identificador inválido');
  return Number(value);
}

function validate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.nombre !== 'string' || !data.nombre.trim() || data.nombre.length > 120 || (data.activo !== undefined && typeof data.activo !== 'boolean'))
    throw new AcademicError(400, 'Nombre de ciudad obligatorio o datos inválidos');
  return {nombre: data.nombre.trim()};
}

export function getAll(filters = {}) {
  if (filters.nombre !== undefined && (typeof filters.nombre !== 'string' || filters.nombre.length > 120)) throw new AcademicError(400, 'Filtro de nombre inválido');
  return cities.filter(city => city.activo && (!filters.nombre || city.nombre.toLocaleLowerCase('es').includes(filters.nombre.toLocaleLowerCase('es')))).map(city => ({...city}));
}
export function getById(id) {
  const city = cities.find(item => item.id === parseId(id) && item.activo);
  if (!city) throw new AcademicError(404, 'Ciudad no encontrada');
  return {...city};
}
export function create(data) {
  const city = {id: nextId++, ...validate(data), activo: true};
  cities.push(city);
  return {...city};
}
export function update(id, data) {
  const city = cities.find(item => item.id === parseId(id) && item.activo);
  if (!city) throw new AcademicError(404, 'Ciudad no encontrada');
  Object.assign(city, validate(data));
  return {...city};
}
export function remove(id) {
  const city = cities.find(item => item.id === parseId(id) && item.activo);
  if (!city) throw new AcademicError(404, 'Ciudad no encontrada');
  if (getAttractions({id_ciudad:city.id}).length) throw new AcademicError(400, 'Desactiva primero los atractivos asociados a esta ciudad');
  city.activo = false;
  return {...city};
}
