import { prisma } from '../../config/prisma.js';

export class InputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const parseId = (value) => {
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) {
    throw new InputError('Identificador inválido');
  }
  return Number(value);
};

const toSlug = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

function normalizePayload(input, partial = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new InputError('Datos inválidos');
  }

  const result = {};
  const rawName = input.name ?? input.nombre;
  if (rawName !== undefined) {
    if (typeof rawName !== 'string' || rawName.trim().length < 2 || rawName.trim().length > 80) {
      throw new InputError('Nombre de categoría inválido');
    }
    result.name = rawName.trim();
  } else if (!partial) {
    throw new InputError('Nombre obligatorio');
  }

  const rawSlug = input.slug ?? input.identificador_url ?? (result.name && !partial ? toSlug(result.name) : undefined);
  if (rawSlug !== undefined) {
    const cleanSlug = toSlug(rawSlug);
    if (cleanSlug.length < 2) throw new InputError('Slug de categoría inválido');
    result.slug = cleanSlug;
  }

  const rawDesc = input.description ?? input.descripcion;
  if (rawDesc !== undefined) {
    if (rawDesc !== null && (typeof rawDesc !== 'string' || rawDesc.length > 255)) {
      throw new InputError('Descripción inválida');
    }
    result.description = rawDesc?.trim() ?? null;
  }

  if (partial && !Object.keys(result).length) {
    throw new InputError('Ningún campo para actualizar');
  }
  return result;
}

export async function getAll() {
  return prisma.category.findMany({
    where: { active: true },
    orderBy: { name: 'asc' },
  });
}

export async function getById(value) {
  const category = await prisma.category.findUnique({ where: { id: parseId(value) } });
  if (!category?.active) throw new InputError('Categoría no encontrada', 404);
  return category;
}

export async function create(input) {
  const data = normalizePayload(input);
  const existing = await prisma.category.findFirst({
    where: { OR: [{ name: data.name }, { slug: data.slug }] },
  });
  if (existing) throw new InputError('Ya existe una categoría con ese nombre o identificador', 409);
  return prisma.category.create({ data });
}

export async function update(value, input) {
  const key = parseId(value);
  await getById(key);
  const data = normalizePayload(input, true);
  if (data.name || data.slug) {
    const conflict = await prisma.category.findFirst({
      where: {
        id: { not: key },
        OR: [
          ...(data.name ? [{ name: data.name }] : []),
          ...(data.slug ? [{ slug: data.slug }] : []),
        ],
      },
    });
    if (conflict) throw new InputError('Conflicto con otra categoría existente', 409);
  }
  return prisma.category.update({ where: { id: key }, data });
}

export async function remove(value) {
  const key = parseId(value);
  await getById(key);
  const [activeAttractions, activeExperiences] = await Promise.all([
    prisma.attraction.count({ where: { categoryId: key, active: true } }),
    prisma.experience.count({ where: { categoryId: key, active: true } }),
  ]);
  if (activeAttractions > 0 || activeExperiences > 0) {
    throw new InputError('No se puede desactivar la categoría porque tiene registros activos asociados', 409);
  }
  return prisma.category.update({ where: { id: key }, data: { active: false } });
}