import { prisma } from '../../config/prisma.js';

export class InputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const include = { city: { include: { country: true } }, category: true };

const parseId = (value) => {
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) {
    throw new InputError('Identificador inválido');
  }
  return Number(value);
};

const field = (data, english, spanish) => data[english] ?? data[spanish];

function normalizePayload(input, partial = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new InputError('Datos inválidos');
  }

  const result = {};

  for (const [en, es] of [['cityId', 'id_ciudad'], ['categoryId', 'id_categoria']]) {
    const value = field(input, en, es);
    if (value === undefined) {
      if (!partial) throw new InputError(`${en} obligatorio`);
      continue;
    }
    result[en] = parseId(value);
  }

  for (const [en, es, max, required] of [
    ['title', 'titulo', 160, true],
    ['description', 'descripcion', 65000, true],
    ['duration', 'duracion', 60, false],
    ['imageUrl', 'imagen_url', 500, false],
  ]) {
    const value = field(input, en, es);
    if (value === undefined) {
      if (required && !partial) throw new InputError(`${en} obligatorio`);
      continue;
    }
    if (value !== null && (typeof value !== 'string' || value.length > max || (required && !value.trim()))) {
      throw new InputError(`${en} inválido`);
    }
    result[en] = value?.trim() ?? null;
  }

  const price = field(input, 'referencePrice', 'precio_referencial');
  if (price !== undefined) {
    if (price === null) {
      result.referencePrice = null;
    } else {
      const numeric = Number(price);
      if (!Number.isFinite(numeric) || numeric < 0) {
        throw new InputError('Precio referencial inválido');
      }
      result.referencePrice = numeric;
    }
  }

  if (partial && !Object.keys(result).length) {
    throw new InputError('Ningún campo para actualizar');
  }
  return result;
}

async function checkReferences(data) {
  if (data.cityId !== undefined) {
    const city = await prisma.city.findFirst({ where: { id: data.cityId, active: true } });
    if (!city) throw new InputError('Ciudad inexistente o inactiva');
  }
  if (data.categoryId !== undefined) {
    const category = await prisma.category.findFirst({ where: { id: data.categoryId, active: true } });
    if (!category) throw new InputError('Categoría inexistente o inactiva');
  }
}

export async function getAll(filters = {}) {
  const where = {
    active: true,
    city: { active: true, country: { active: true } },
    category: { active: true },
  };
  const title = filters.title ?? filters.titulo ?? filters.search;
  if (title !== undefined && title !== '') {
    if (typeof title !== 'string' || title.length > 160) throw new InputError('Filtro inválido');
    where.title = { contains: title };
  }
  for (const [key, alias] of [['cityId', 'id_ciudad'], ['categoryId', 'id_categoria']]) {
    if (filters[key] !== undefined || filters[alias] !== undefined) {
      where[key] = parseId(filters[key] ?? filters[alias]);
    }
  }
  return prisma.experience.findMany({ where, include, orderBy: { id: 'asc' } });
}

export async function getById(value) {
  const result = await prisma.experience.findUnique({ where: { id: parseId(value) }, include });
  if (!result?.active || !result.city?.active || !result.city?.country?.active || !result.category?.active) {
    throw new InputError('Experiencia no encontrada', 404);
  }
  return result;
}

export async function create(input) {
  const data = normalizePayload(input);
  await checkReferences(data);
  return prisma.experience.create({ data, include });
}

export async function update(value, input) {
  const key = parseId(value);
  await getById(key);
  const data = normalizePayload(input, true);
  await checkReferences(data);
  return prisma.experience.update({ where: { id: key }, data, include });
}

export async function remove(value) {
  const key = parseId(value);
  await getById(key);
  return prisma.experience.update({ where: { id: key }, data: { active: false }, include });
}