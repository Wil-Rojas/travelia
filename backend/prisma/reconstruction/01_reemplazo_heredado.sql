-- OBSOLETO: NO EJECUTAR. Cambio posterior: crear travelia_bd y preservar
-- ecoturismo_db. Este archivo se conserva solo como registro histórico.
-- OBSOLETO: nuevo destino travelia_bd; conservar ecoturismo_db INTACTA.
-- NO EJECUTAR: SQL histórico ensayado para reemplazar objetos en base anterior.
-- Ejecutar ÚNICAMENTE con el backend detenido, respaldo actualizado restaurado
-- y autorización expresa. Seleccionar antes ecoturismo_db; sin FK_CHECKS=0.
-- Cada sentencia DDL confirma inmediatamente: este archivo NO es reversible
-- mediante ROLLBACK; usar 02_recuperacion.sql + SQL privado si falla.
-- Vistas heredadas: tres colisionan con nombres físicos del esquema Prisma.
DROP VIEW `destinos`;
DROP VIEW `paradas_viaje`;
DROP VIEW `tramos_viaje`;
DROP VIEW `usuarios`;
DROP VIEW `viajes`;
DROP TABLE `trip_segments`;
DROP TABLE `trip_stops`;
DROP TABLE `password_reset_tokens`;
DROP TABLE `password_resets`;
DROP TABLE `trips`;
DROP TABLE `site_notices`;
DROP TABLE `destinations`;
DROP TABLE `users`;
DROP TABLE `schema_migrations`;
-- Aplicar luego AMBAS migraciones versionadas con prisma migrate deploy.
-- Ejecutar seed después de comprobar 13 tablas y 15 claves foráneas.
