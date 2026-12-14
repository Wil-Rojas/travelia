import { prisma } from '../../config/prisma.js';

export class InputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const safeSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  role: true,
  active: true,
  authVersion: true,
  createdAt: true,
  updatedAt: true,
};

const parseId = (value) => {
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) {
    throw new InputError('Identificador inválido');
  }
  return Number(value);
};

export async function getAll({ search } = {}) {
  const q = String(search || '').trim();
  const where = q
    ? {
        OR: [
          { firstName: { contains: q } },
          { lastName: { contains: q } },
          { email: { contains: q } },
        ],
      }
    : {};
  return prisma.user.findMany({
    where,
    select: safeSelect,
    orderBy: { id: 'asc' },
  });
}

export async function getById(value) {
  const user = await prisma.user.findUnique({
    where: { id: parseId(value) },
    select: safeSelect,
  });
  if (!user) throw new InputError('Usuario no encontrado', 404);
  return user;
}

export async function updateProfile(value, input) {
  const key = parseId(value);
  await getById(key);

  const data = {};
  const firstName = input.firstName ?? input.nombre;
  const lastName = input.lastName ?? input.apellido;

  if (firstName !== undefined) {
    if (typeof firstName !== 'string' || firstName.trim().length < 2 || firstName.trim().length > 100) {
      throw new InputError('Nombre inválido');
    }
    data.firstName = firstName.trim();
  }
  if (lastName !== undefined) {
    if (typeof lastName !== 'string' || lastName.trim().length < 2 || lastName.trim().length > 100) {
      throw new InputError('Apellido inválido');
    }
    data.lastName = lastName.trim();
  }

  if (!Object.keys(data).length) throw new InputError('Ningún campo válido para actualizar');

  return prisma.user.update({
    where: { id: key },
    data,
    select: safeSelect,
  });
}

export async function setRoleAndStatus(value, { role, active }) {
  const key = parseId(value);
  await getById(key);

  const data = {};
  if (role !== undefined) {
    if (!['VIAJERO', 'ADMINISTRADOR'].includes(role)) {
      throw new InputError('Rol inválido');
    }
    data.role = role;
  }
  if (active !== undefined) {
    if (typeof active !== 'boolean') {
      throw new InputError('Estado activo inválido');
    }
    data.active = active;
  }

  if (!Object.keys(data).length) throw new InputError('Ningún cambio administrativo especificado');

  // Incrementar authVersion invalida tokens JWT previos de forma inmediata
  data.authVersion = { increment: 1 };

  return prisma.user.update({
    where: { id: key },
    data,
    select: safeSelect,
  });
}