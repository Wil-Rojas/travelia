import { prisma } from '../../config/prisma.js';

export class InputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const include = {
  city: { include: { country: true } },
  attraction: true,
};

const parseId = (value) => {
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) {
    throw new InputError('Identificador inválido');
  }
  return Number(value);
};

async function assertTripOwner(tripId, userId) {
  const trip = await prisma.trip.findFirst({
    where: { id: parseId(tripId), ...(userId !== undefined ? { userId: parseId(userId) } : {}) },
  });
  if (!trip) throw new InputError('Viaje no encontrado o sin permisos', 404);
  return trip;
}

export async function listByTrip(tripId, userId) {
  await assertTripOwner(tripId, userId);
  return prisma.itineraryStop.findMany({
    where: { tripId: parseId(tripId) },
    include,
    orderBy: { order: 'asc' },
  });
}

export async function addStop(tripId, userId, input) {
  const tId = parseId(tripId);
  await assertTripOwner(tId, userId);

  const cityId = parseId(input.cityId ?? input.id_ciudad);
  const city = await prisma.city.findFirst({ where: { id: cityId, active: true } });
  if (!city) throw new InputError('Ciudad inexistente o inactiva');

  const rawAttraction = input.attractionId ?? input.id_atractivo;
  let attractionId = null;
  if (rawAttraction !== undefined && rawAttraction !== null) {
    attractionId = parseId(rawAttraction);
    const attraction = await prisma.attraction.findFirst({
      where: { id: attractionId, cityId, active: true },
    });
    if (!attraction) throw new InputError('Atractivo inválido o no pertenece a la ciudad seleccionada');
  }

  const lastStop = await prisma.itineraryStop.findFirst({
    where: { tripId: tId },
    orderBy: { order: 'desc' },
    select: { order: true },
  });
  const order = input.order ?? input.orden ?? (lastStop ? lastStop.order + 1 : 1);

  const rawDate = input.visitDate ?? input.fecha_visita;
  const visitDate = rawDate ? new Date(`${String(rawDate).slice(0, 10)}T00:00:00.000Z`) : null;
  const notes = input.notes ?? input.notas ?? null;
  const durationMin = input.durationMin ?? input.duracion_min ?? 120;

  return prisma.itineraryStop.create({
    data: {
      tripId: tId,
      cityId,
      attractionId,
      order: Number(order),
      visitDate,
      notes: notes ? String(notes).trim().slice(0, 1000) : null,
      durationMin: Number(durationMin),
    },
    include,
  });
}

export async function reorderStops(tripId, userId, stops) {
  const tId = parseId(tripId);
  await assertTripOwner(tId, userId);

  if (!Array.isArray(stops) || stops.length === 0) {
    throw new InputError('Debes enviar al menos una parada');
  }

  // Evita colisiones en el índice único @@unique([tripId, order]) usando desplazamientos temporales negativos
  return prisma.$transaction(async (tx) => {
    for (let i = 0; i < stops.length; i += 1) {
      const stopId = parseId(stops[i].id);
      await tx.itineraryStop.updateMany({
        where: { id: stopId, tripId: tId },
        data: { order: -(i + 1) },
      });
    }
    for (let i = 0; i < stops.length; i += 1) {
      const stopId = parseId(stops[i].id);
      const targetOrder = parseId(stops[i].order ?? stops[i].orden ?? i + 1);
      const rawDate = stops[i].visitDate ?? stops[i].fecha_visita;
      await tx.itineraryStop.updateMany({
        where: { id: stopId, tripId: tId },
        data: {
          order: targetOrder,
          ...(rawDate !== undefined
            ? { visitDate: rawDate ? new Date(`${String(rawDate).slice(0, 10)}T00:00:00.000Z`) : null }
            : {}),
        },
      });
    }
    return tx.itineraryStop.findMany({
      where: { tripId: tId },
      include,
      orderBy: { order: 'asc' },
    });
  });
}

export async function removeStop(tripId, userId, stopId) {
  const tId = parseId(tripId);
  const sId = parseId(stopId);
  await assertTripOwner(tId, userId);

  const existing = await prisma.itineraryStop.findFirst({ where: { id: sId, tripId: tId } });
  if (!existing) throw new InputError('Parada no encontrada', 404);

  await prisma.itineraryStop.delete({ where: { id: sId } });

  // Compactar numeración correlativa tras eliminar
  const remaining = await prisma.itineraryStop.findMany({
    where: { tripId: tId },
    orderBy: { order: 'asc' },
  });
  for (let i = 0; i < remaining.length; i += 1) {
    if (remaining[i].order !== i + 1) {
      await prisma.itineraryStop.update({
        where: { id: remaining[i].id },
        data: { order: i + 1 },
      });
    }
  }
  return { deleted: true, id: sId };
}