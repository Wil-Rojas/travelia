-- OBSOLETO: NO EJECUTAR. ecoturismo_db permanece intacta; la nueva definitiva
-- es travelia_bd. Ver PROCEDIMIENTO_TRAVELIA_BD.md.
-- OBSOLETO: no restaurar sobre ecoturismo_db; permanece intacta.
-- No ejecutar para reparar XAMPP ni para reconstruir travelia_bd.
-- Mantener Node detenido. Ejecutar SOLO si la fase 01 comenzó y existen
-- estructuras Prisma que impiden la restauración del respaldo privado.
-- Esta secuencia admite tablas no creadas por un fallo parcial; no tocar tablas
-- desconocidas. Seleccionar ecoturismo_db antes de ejecutarla.
DROP TABLE IF EXISTS `tramos_viaje`;
DROP TABLE IF EXISTS `tokens_recuperacion`;
DROP TABLE IF EXISTS `avisos_sitio`;
DROP TABLE IF EXISTS `itinerarios`;
DROP TABLE IF EXISTS `viajes`;
DROP TABLE IF EXISTS `climas`;
DROP TABLE IF EXISTS `platos_tipicos`;
DROP TABLE IF EXISTS `experiencias`;
DROP TABLE IF EXISTS `atractivos`;
DROP TABLE IF EXISTS `categorias`;
DROP TABLE IF EXISTS `ciudades`;
DROP TABLE IF EXISTS `paises`;
DROP TABLE IF EXISTS `usuarios`;
DROP TABLE IF EXISTS `_prisma_migrations`;
-- Restaurar el SQL privado VERIFICADO en ecoturismo_db (sin CREATE DATABASE).
-- Reiniciar backend heredado solo tras confirmar 9 tablas/8 FK y datos críticos.
