-- Metadatos de origen; no modifica ni elimina las dos migraciones previas.
ALTER TABLE `paises` ADD COLUMN `proveedor` VARCHAR(30) NOT NULL DEFAULT 'catalog',
    ADD COLUMN `fecha_sincronizacion` DATETIME(3) NULL;
