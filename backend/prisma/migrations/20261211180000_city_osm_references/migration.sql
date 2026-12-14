-- CreateTable
CREATE TABLE `referencias_osm_ciudad` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_ciudad` INTEGER NOT NULL,
    `tipo_osm` VARCHAR(8) NOT NULL,
    `id_osm` BIGINT UNSIGNED NOT NULL,
    `url_objeto` VARCHAR(160) NOT NULL,
    `licencia` VARCHAR(30) NOT NULL DEFAULT 'ODbL 1.0',
    `fecha_consulta` DATETIME(3) NOT NULL,
    `fecha_base_osm` DATETIME(3) NULL,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `referencias_osm_ciudad_id_ciudad_idx`(`id_ciudad`),
    UNIQUE INDEX `referencias_osm_ciudad_tipo_osm_id_osm_key`(`tipo_osm`, `id_osm`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `referencias_osm_ciudad` ADD CONSTRAINT `referencias_osm_ciudad_id_ciudad_fkey` FOREIGN KEY (`id_ciudad`) REFERENCES `ciudades`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
