-- CreateTable
CREATE TABLE `favoritos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_usuario` INTEGER NOT NULL,
    `clave_destino` VARCHAR(80) NOT NULL,
    `id_pais` INTEGER NULL,
    `id_ciudad` INTEGER NULL,
    `id_atractivo` INTEGER NULL,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `favoritos_id_pais_idx`(`id_pais`),
    INDEX `favoritos_id_ciudad_idx`(`id_ciudad`),
    INDEX `favoritos_id_atractivo_idx`(`id_atractivo`),
    UNIQUE INDEX `favoritos_id_usuario_clave_destino_key`(`id_usuario`, `clave_destino`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `presupuestos_viaje` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_viaje` INTEGER NOT NULL,
    `moneda` CHAR(3) NOT NULL,
    `presupuesto_total` DECIMAL(16, 2) NOT NULL,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fecha_actualizacion` DATETIME(3) NOT NULL,

    UNIQUE INDEX `presupuestos_viaje_id_viaje_key`(`id_viaje`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `gastos_viaje` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_presupuesto` INTEGER NOT NULL,
    `categoria` VARCHAR(24) NOT NULL,
    `descripcion` VARCHAR(240) NOT NULL,
    `previsto` BOOLEAN NOT NULL DEFAULT false,
    `moneda_original` CHAR(3) NOT NULL,
    `importe_original` DECIMAL(16, 2) NOT NULL,
    `importe_convertido` DECIMAL(16, 2) NOT NULL,
    `tasa_aplicada` DECIMAL(20, 10) NOT NULL,
    `fecha_tasa` DATE NULL,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `gastos_viaje_id_presupuesto_idx`(`id_presupuesto`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `favoritos` ADD CONSTRAINT `favoritos_id_usuario_fkey` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `favoritos` ADD CONSTRAINT `favoritos_id_pais_fkey` FOREIGN KEY (`id_pais`) REFERENCES `paises`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `favoritos` ADD CONSTRAINT `favoritos_id_ciudad_fkey` FOREIGN KEY (`id_ciudad`) REFERENCES `ciudades`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `favoritos` ADD CONSTRAINT `favoritos_id_atractivo_fkey` FOREIGN KEY (`id_atractivo`) REFERENCES `atractivos`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `presupuestos_viaje` ADD CONSTRAINT `presupuestos_viaje_id_viaje_fkey` FOREIGN KEY (`id_viaje`) REFERENCES `viajes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `gastos_viaje` ADD CONSTRAINT `gastos_viaje_id_presupuesto_fkey` FOREIGN KEY (`id_presupuesto`) REFERENCES `presupuestos_viaje`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
