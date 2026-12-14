-- CreateTable
CREATE TABLE `usuarios` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(100) NOT NULL,
    `apellido` VARCHAR(100) NOT NULL,
    `correo` VARCHAR(150) NOT NULL,
    `contrasena_hash` VARCHAR(255) NOT NULL,
    `rol` ENUM('VIAJERO', 'ADMINISTRADOR') NOT NULL DEFAULT 'VIAJERO',
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fecha_actualizacion` DATETIME(3) NOT NULL,

    UNIQUE INDEX `usuarios_correo_key`(`correo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `paises` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(120) NOT NULL,
    `codigo_iso` VARCHAR(3) NOT NULL,
    `continente` VARCHAR(60) NOT NULL,
    `descripcion` TEXT NULL,
    `imagen_url` VARCHAR(500) NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fecha_actualizacion` DATETIME(3) NOT NULL,

    UNIQUE INDEX `paises_nombre_key`(`nombre`),
    UNIQUE INDEX `paises_codigo_iso_key`(`codigo_iso`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ciudades` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_pais` INTEGER NOT NULL,
    `nombre` VARCHAR(120) NOT NULL,
    `descripcion` TEXT NULL,
    `latitud` DECIMAL(10, 7) NULL,
    `longitud` DECIMAL(10, 7) NULL,
    `altitud` INTEGER NULL,
    `dias_recomendados` VARCHAR(50) NULL,
    `imagen_url` VARCHAR(500) NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fecha_actualizacion` DATETIME(3) NOT NULL,

    INDEX `ciudades_id_pais_idx`(`id_pais`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `categorias` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(80) NOT NULL,
    `identificador_url` VARCHAR(80) NOT NULL,
    `descripcion` VARCHAR(255) NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `categorias_nombre_key`(`nombre`),
    UNIQUE INDEX `categorias_identificador_url_key`(`identificador_url`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `atractivos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_ciudad` INTEGER NOT NULL,
    `id_categoria` INTEGER NOT NULL,
    `nombre` VARCHAR(160) NOT NULL,
    `descripcion` TEXT NOT NULL,
    `ubicacion` VARCHAR(255) NOT NULL,
    `recomendaciones` TEXT NULL,
    `imagen_url` VARCHAR(500) NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fecha_actualizacion` DATETIME(3) NOT NULL,

    INDEX `atractivos_id_ciudad_idx`(`id_ciudad`),
    INDEX `atractivos_id_categoria_idx`(`id_categoria`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `experiencias` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_ciudad` INTEGER NOT NULL,
    `id_categoria` INTEGER NOT NULL,
    `titulo` VARCHAR(160) NOT NULL,
    `descripcion` TEXT NOT NULL,
    `duracion` VARCHAR(60) NULL,
    `precio_referencial` DECIMAL(10, 2) NULL,
    `imagen_url` VARCHAR(500) NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fecha_actualizacion` DATETIME(3) NOT NULL,

    INDEX `experiencias_id_ciudad_idx`(`id_ciudad`),
    INDEX `experiencias_id_categoria_idx`(`id_categoria`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `platos_tipicos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_ciudad` INTEGER NOT NULL,
    `nombre` VARCHAR(140) NOT NULL,
    `descripcion` TEXT NOT NULL,
    `ingredientes` TEXT NULL,
    `imagen_url` VARCHAR(500) NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fecha_actualizacion` DATETIME(3) NOT NULL,

    INDEX `platos_tipicos_id_ciudad_idx`(`id_ciudad`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `climas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_ciudad` INTEGER NOT NULL,
    `condicion` VARCHAR(80) NOT NULL,
    `temperatura_actual` DECIMAL(5, 2) NOT NULL,
    `temperatura_minima` DECIMAL(5, 2) NOT NULL,
    `temperatura_maxima` DECIMAL(5, 2) NOT NULL,
    `humedad` INTEGER NULL,
    `recomendacion` TEXT NULL,
    `fecha_actualizacion` DATETIME(3) NOT NULL,

    UNIQUE INDEX `climas_id_ciudad_key`(`id_ciudad`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `viajes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_usuario` INTEGER NOT NULL,
    `nombre` VARCHAR(160) NOT NULL,
    `descripcion` TEXT NULL,
    `fecha_inicio` DATE NULL,
    `fecha_fin` DATE NULL,
    `estado` ENUM('BORRADOR', 'PLANIFICADO', 'COMPLETADO') NOT NULL DEFAULT 'PLANIFICADO',
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fecha_actualizacion` DATETIME(3) NOT NULL,

    INDEX `viajes_id_usuario_idx`(`id_usuario`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `itinerarios` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_viaje` INTEGER NOT NULL,
    `id_ciudad` INTEGER NOT NULL,
    `id_atractivo` INTEGER NULL,
    `orden` INTEGER NOT NULL,
    `fecha_visita` DATE NULL,
    `notas` TEXT NULL,
    `fecha_creacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `itinerarios_id_viaje_idx`(`id_viaje`),
    INDEX `itinerarios_id_ciudad_idx`(`id_ciudad`),
    INDEX `itinerarios_id_atractivo_idx`(`id_atractivo`),
    UNIQUE INDEX `itinerarios_id_viaje_orden_key`(`id_viaje`, `orden`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ciudades` ADD CONSTRAINT `ciudades_id_pais_fkey` FOREIGN KEY (`id_pais`) REFERENCES `paises`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `atractivos` ADD CONSTRAINT `atractivos_id_ciudad_fkey` FOREIGN KEY (`id_ciudad`) REFERENCES `ciudades`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `atractivos` ADD CONSTRAINT `atractivos_id_categoria_fkey` FOREIGN KEY (`id_categoria`) REFERENCES `categorias`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `experiencias` ADD CONSTRAINT `experiencias_id_ciudad_fkey` FOREIGN KEY (`id_ciudad`) REFERENCES `ciudades`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `experiencias` ADD CONSTRAINT `experiencias_id_categoria_fkey` FOREIGN KEY (`id_categoria`) REFERENCES `categorias`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `platos_tipicos` ADD CONSTRAINT `platos_tipicos_id_ciudad_fkey` FOREIGN KEY (`id_ciudad`) REFERENCES `ciudades`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `climas` ADD CONSTRAINT `climas_id_ciudad_fkey` FOREIGN KEY (`id_ciudad`) REFERENCES `ciudades`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `viajes` ADD CONSTRAINT `viajes_id_usuario_fkey` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `itinerarios` ADD CONSTRAINT `itinerarios_id_viaje_fkey` FOREIGN KEY (`id_viaje`) REFERENCES `viajes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `itinerarios` ADD CONSTRAINT `itinerarios_id_ciudad_fkey` FOREIGN KEY (`id_ciudad`) REFERENCES `ciudades`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `itinerarios` ADD CONSTRAINT `itinerarios_id_atractivo_fkey` FOREIGN KEY (`id_atractivo`) REFERENCES `atractivos`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
