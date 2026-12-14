// Metadatos de disponibilidad HTTP, no representan CRUD ni consultan MySQL.
export const diagnosticModules = Object.freeze([
  'auth', 'users', 'countries', 'cities', 'categories', 'attractions',
  'experiences', 'dishes', 'weather', 'trips', 'itineraries', 'favorites', 'admin'
]);

export function moduleAvailability(module) {
  return { success: true, module, message: `Módulo de ${module} de TRAVELIA disponible`, mode: 'test' };
}
