-- AlterTable
ALTER TABLE `usuarios` ADD COLUMN `version_autenticacion` INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `ciudades` ADD COLUMN `altitud_texto` VARCHAR(50) NULL,
    ADD COLUMN `destacado` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `destacados_json` LONGTEXT NOT NULL DEFAULT '[]',
    ADD COLUMN `duracion` VARCHAR(50) NULL,
    ADD COLUMN `identificador_externo` VARCHAR(80) NULL,
    ADD COLUMN `proveedor` VARCHAR(30) NOT NULL DEFAULT 'catalog',
    ADD COLUMN `region` VARCHAR(120) NULL,
    ADD COLUMN `tipo_lugar` VARCHAR(30) NOT NULL DEFAULT 'city';

-- AlterTable
ALTER TABLE `atractivos` ADD COLUMN `destacado` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `destacados_json` LONGTEXT NOT NULL DEFAULT '[]',
    ADD COLUMN `duracion` VARCHAR(50) NULL,
    ADD COLUMN `identificador_externo` VARCHAR(80) NULL,
    ADD COLUMN `latitud` DECIMAL(10, 7) NULL,
    ADD COLUMN `longitud` DECIMAL(10, 7) NULL,
    ADD COLUMN `proveedor` VARCHAR(30) NOT NULL DEFAULT 'catalog',
    ADD COLUMN `tipo_lugar` VARCHAR(30) NOT NULL DEFAULT 'place';

-- AlterTable
ALTER TABLE `viajes` ADD COLUMN `distancia_total_km` DECIMAL(10, 1) NULL,
    ADD COLUMN `duracion_total_min` INTEGER NULL,
    ADD COLUMN `fecha_calculo_ruta` DATETIME(3) NULL,
    ADD COLUMN `fuente_ruta` VARCHAR(20) NOT NULL DEFAULT 'demo',
    ADD COLUMN `geometria_ruta_json` LONGTEXT NULL,
    ADD COLUMN `modo_transporte` VARCHAR(20) NOT NULL DEFAULT 'driving';

-- AlterTable
ALTER TABLE `itinerarios` ADD COLUMN `duracion_min` INTEGER NULL DEFAULT 120;

-- CreateTable
CREATE TABLE `tokens_recuperacion` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_usuario` INTEGER NOT NULL,
    `hash_token` CHAR(64) NOT NULL,
    `fecha_expiracion` DATETIME(3) NOT NULL,
    `fecha_uso` DATETIME(3) NULL,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `tokens_recuperacion_hash_token_key`(`hash_token`),
    INDEX `tokens_recuperacion_id_usuario_idx`(`id_usuario`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `avisos_sitio` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `titulo` VARCHAR(160) NOT NULL,
    `contenido` TEXT NOT NULL,
    `activo` BOOLEAN NOT NULL DEFAULT false,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fecha_actualizacion` DATETIME(3) NOT NULL,

    INDEX `avisos_sitio_activo_idx`(`activo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tramos_viaje` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_viaje` INTEGER NOT NULL,
    `id_parada_origen` INTEGER NOT NULL,
    `id_parada_destino` INTEGER NOT NULL,
    `orden` INTEGER NOT NULL,
    `modo_transporte` VARCHAR(20) NOT NULL,
    `distancia_estimada_km` DECIMAL(10, 1) NULL,
    `duracion_estimada_min` INTEGER NULL,
    `es_demo` BOOLEAN NOT NULL DEFAULT true,

    INDEX `tramos_viaje_id_viaje_idx`(`id_viaje`),
    INDEX `tramos_viaje_id_parada_origen_idx`(`id_parada_origen`),
    INDEX `tramos_viaje_id_parada_destino_idx`(`id_parada_destino`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `ciudades_identificador_externo_key` ON `ciudades`(`identificador_externo`);

-- CreateIndex
CREATE UNIQUE INDEX `atractivos_identificador_externo_key` ON `atractivos`(`identificador_externo`);

-- AddForeignKey
ALTER TABLE `tokens_recuperacion` ADD CONSTRAINT `tokens_recuperacion_id_usuario_fkey` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tramos_viaje` ADD CONSTRAINT `tramos_viaje_id_viaje_fkey` FOREIGN KEY (`id_viaje`) REFERENCES `viajes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tramos_viaje` ADD CONSTRAINT `tramos_viaje_id_parada_origen_fkey` FOREIGN KEY (`id_parada_origen`) REFERENCES `itinerarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tramos_viaje` ADD CONSTRAINT `tramos_viaje_id_parada_destino_fkey` FOREIGN KEY (`id_parada_destino`) REFERENCES `itinerarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
