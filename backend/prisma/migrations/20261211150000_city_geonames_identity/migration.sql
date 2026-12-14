-- CreateTable
CREATE TABLE `identidades_geonames_ciudad` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_ciudad` INTEGER NOT NULL,
    `id_geonames` INTEGER NOT NULL,
    `id_wikidata` VARCHAR(20) NOT NULL,
    `latitud_geonames` DECIMAL(10, 7) NOT NULL,
    `longitud_geonames` DECIMAL(10, 7) NOT NULL,
    `url_geonames` VARCHAR(200) NOT NULL,
    `licencia_geonames` VARCHAR(30) NOT NULL DEFAULT 'CC BY 4.0',
    `fecha_consulta` DATETIME(3) NOT NULL,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `identidades_geonames_ciudad_id_ciudad_key`(`id_ciudad`),
    UNIQUE INDEX `identidades_geonames_ciudad_id_geonames_key`(`id_geonames`),
    UNIQUE INDEX `identidades_geonames_ciudad_id_wikidata_key`(`id_wikidata`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `identidades_geonames_ciudad` ADD CONSTRAINT `identidades_geonames_ciudad_id_ciudad_fkey` FOREIGN KEY (`id_ciudad`) REFERENCES `ciudades`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
