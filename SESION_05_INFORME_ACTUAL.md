# TRAVELIA — Sesión 05: informe actual (6/12/2026)

**Control 10/12/2026 — Wikimedia/Overpass:** contrato y componente turístico preparados con contacto pendiente. E2E muestra indisponibilidad auténtica; **no son capturas Postman Desktop** ni prueba del proveedor. No se cambiaron colección, entorno ni capturas 52+; Sesión 05 abierta.

**Continuación 10/12/2026:** countries.dev/GeoNames aporta ficha de país y ciudades visibles solo bajo demanda, sin modificar `travelia_bd`; pruebas automatizadas internacionales 12 ciudades. Postman Desktop y capturas reales siguen pendientes, colección y entorno sin secretos no se alteraron. La evidencia de Playwright **no** sustituye las capturas Postman de la Sesión 05.

## Continuación 9/12/2026 — estado verificado

La sesión **sigue abierta**. Antes y después de cambios de código se conservó la base definitiva (249 países, 26 ciudades, 13 atractivos, 6 categorías, 1 clima, un administrador y 3 migraciones, sin leer credenciales); respaldo privado restaurado en temporal con SHA-256 `4c1c9bffaa27adb3271b1348dd40a3052cec0d11c2f3e8911853b936d87fa2d9`. Frankfurter v2 y ORS HeiGIT (tres rutas reales con clave local) están descritos en [integraciones](INTEGRACIONES_API_TRAVELIA.md); el conversor no persiste presupuestos. Regresión: **76/76 Node** y **17/17 Playwright**, bases temporales eliminadas. [Auditoría](AUDITORIA_INTEGRAL_TRAVELIA.md) · [cuentas pendientes](CUENTAS_API_TRAVELIA.md). Las cifras/estados antiguos más abajo son históricos.

### Postman Desktop (pendiente de capturas)

1. Desde una **terminal interactiva local**, con MariaDB funcionando y `backend/.env` apuntando a `travelia_bd`, ejecutar `cd backend` y `node scripts/postman-session05.mjs`. El script exige TTY, crea **otra base** `travelia_test_*`, aplica migraciones y semilla SOLO allí, pide contraseña oculta para un **nuevo admin temporal** y presenta `baseUrl`, `adminEmail`, `cityId` y `categoryId`. **No se ejecutó aquí de forma interactiva ni se capturó Postman**; comprobar ese procedimiento antes de usarlo en clase. No usar `admin@travelia.com`.
2. En Postman Desktop importar la colección y entorno `TRAVELIA_SESION_05.postman_*.json`; activar el entorno. Copiar los valores temporales mostrados, introducir personalmente `adminPassword` **solo como valor local**, y ejecutar `00. Autenticación administrativa`. Confirmar HTTP 200; el script guarda el token solo en el entorno Postman local; no mostrarlo en capturas ni exportarlo. No reutilizar la contraseña fuera de la temporal.
3. Ejecutar 11.1 POST (201, guardar `attractionId`), 11.2 GET (200, relaciones), 11.3 GET ID (200), 11.4 PUT (200), 11.5 DELETE lógico (200, luego GET ID 404), 11.6 POST segundo registro (201). Para 400 enviar POST sin nombre; para 401 omitir `Authorization` de POST; para 403 usar token de VIAJERO temporal obtenido en registro separado (no habilitar por simple cambio de rol en el cliente); para 404 consultar identificador numérico inexistente. Documentar resultado **real** de cada intento.
4. Dejar abierta la terminal y escribir `r` + Enter; comprobar mensaje de reinicio sobre la **misma** base temporal. Postman: 11.7 GET `persistenceId` debe devolver 200 y el mismo ID. Al finalizar escribir `q` + Enter: el script elimina exclusivamente la base que creó. Borrar del entorno los valores sensibles locales y **no exportar** el entorno editado. Sin otro proceso ni escritura sobre `travelia_bd`.
5. Capturas reales desde **Postman Desktop**: nueva numeración después de 51 (p. ej. 52 autenticación con token/contraseña ocultos, 53 POST, 54 GET, 55 GET ID, 56 PUT, 57 DELETE, 58 segundo POST, 59 GET después de reinicio), más evidencia de HTTP 400/401/403/404 sin datos privados. No se generó ninguno de estos PNG ni se cierra la sesión hasta realizarlos y autorizar publicación.


## Consolidación posterior de APIs existentes y panel (6/12/2026)

Sin reconstrucción de base ni nuevas migraciones: `npx prisma validate` y `migrate status` correctos (**3** migraciones). Inspección SQL de solo lectura: MariaDB **10.11.19**, 14 tablas incluyendo `_prisma_migrations`, **15 FK**, países **249**, ciudades **12**, climas **1**, categorías **5**, atractivos **8**, experiencias/platos/usuarios/viajes **0**. Las 10 entidades de dominio y tablas auxiliares permanecen. El respaldo privado restaurado antes de este ajuste se documenta más abajo; esta intervención no escribió en `travelia_bd`.

- Público: selección de siete regiones y países FIRST.org; `/api/cities` ahora alimenta el control de ciudades por país, con búsqueda de sugerencias Photon/OpenWeather y estado de disponibilidad. Las fichas y sus atractivos se muestran cuando hay datos reales; fotos curadas/Unsplash atribuidas y clima OpenWeather o última lectura fechada y **desactualizada**. Mapas de localización enlazan a OSM; una estimación DEMO no es una ruta vial real. Usuarios y viajes siguen exclusivamente en la API REST/MariaDB.
- Panel: tablas de países, ciudades, categorías, atractivos, experiencias, platos y clima; búsqueda, filtro de visibilidad, ISO o región según recurso, paginación y acciones de visibilidad. Indicadores de conteo consultan Prisma; solo se muestran totales de viajes y paradas, no itinerarios de terceros. Sincronización de países idempotente; sincronización de ciudad Berlín/Alemania en temporal creó una y después cero; ocultarla y sincronizarla no la reactivó. La prueba temporal también conservó una edición de nombre de país y su ocultación. La sesión ADMINISTRADOR se validó por backend. Fecha de último dato guardado y errores en memoria para sincronizaciones están visibles; **no** hay monitoreo continuo ni histórico SQL de fallos de proveedores. La edición completa de fichas de país/ciudad/categoría no está implementada; atractivos conservan su CRUD REST administrativo y clima es de solo lectura.
- Verificaciones finales: `npm run check`, `npm run build`, `git diff --check` correctos; **71/71** Node en base aislada, **5/5** Playwright de solo lectura incluyendo las siete regiones y ciudad de Perú, y suite funcional temporal con **17/17 indicadores verdaderos**, navegador de panel, itinerarios, permisos, filtros, reinicio Node e idempotencia. `verify:integrations` devolvió cuatro proveedores OK y OpenRouteService **pendiente/DEMO** (exit 1). FIRST respondió 249 de forma independiente. No se hicieron pruebas de escritura en la definitiva.
- Evidencias nuevas auténticas: figura **49** panel con búsqueda/filtro sobre base temporal eliminada; **50** exploración de país y ciudad sobre base real en modo lectura; **51** panel responsive a 390 px sobre base temporal eliminada. Se conservó 48 sin sobrescribir. Ver [índice](evidencias/sesion05/INDICE_CAPTURAS.md).

**Pendientes:** contraseña privada y cuenta permanente del administrador, capturas verdaderas de Postman Desktop, publicación GitHub expresamente autorizada; proveedor verificable de experiencias, gastronomía y descripciones; rutas viales reales OpenRouteService. Ni commit ni push realizados. Los apartados históricos siguientes conservan sus fechas y no sustituyen esta actualización.

Este informe complementa, sin sustituir ni modificar, `Sesion5_Base_Datos_Prisma_Persistencia_TRAVELIA.docx`. Los resultados de documentos y capturas anteriores a la reinstalación de XAMPP son históricos. **La base nueva no fue restaurada desde una base anterior.** No se ha hecho commit ni push.

> **Actualización posterior, 6/12/2026:** los apartados 8, 14, 15 y la columna de dos migraciones de la matriz reflejan el momento **anterior a la integración internacional**; se mantienen como cronología. El estado comprobado ahora: Prisma 7.10.1, **3 migraciones al día** (se añadió `20261206210000_country_source_metadata` sin cambiar las dos anteriores), **249 países**, **12 ciudades** (Berlín desde OpenWeather Geocoding), **1 lectura de clima real**, 8 atractivos, 5 categorías, 0 usuarios, 0 viajes, 0 experiencias y 0 platos. Se conservan 15 FK. La sincronización FIRST.org creó 241 registros nuevos y la segunda no duplicó; preserva nombres, regiones y visibilidad editados. `GET /api/countries` consulta FIRST con caché y fallback guardado rotulado como desactualizado; el panel permite revisar y ocultar registros y sincronizar países y ciudades bajo sesión ADMINISTRADOR. La figura **48** muestra el panel con administrador de prueba en **base temporal eliminada**, nunca una cuenta definitiva. [Índice](evidencias/sesion05/INDICE_CAPTURAS.md) · [Matriz real de proveedores y límites](INTEGRACIONES_API_TRAVELIA.md). No se ha creado contraseña de administrador permanente.

> **Respaldo verificado tras esta integración:** `C:\Users\UsuarioRed\AppData\Local\Temp\opencode\travelia-private-backup-z5DZSM\travelia_bd.sql` (55964 bytes; SHA-256 `a113f74bf0dde427cdaa864b8d64085138f0c5bfde9384f4692aff792f580c8e`). Restauración en esquema temporal y cotejo de 14 tablas, sus conteos y 15 FK: correctos; temporal eliminado. El respaldo de 22390 bytes citado en §15 corresponde al **estado anterior** y se conservó, sin restaurarlo sobre `travelia_bd`. La prueba funcional aislada verificó API FIRST, protección del catálogo, idempotencia, ocultación preservada y panel; 71/71 Node, 4/4 Playwright solo lectura, `npm run check` y `npm run build` pasaron. OpenRouteService **no respondió con ruta real** en la prueba, devolvió DEMO. Postman Desktop, admin permanente y publicación GitHub siguen pendientes.

## 1. Presentación
Se continúa sobre el mismo proyecto React/Express; solo se construyó nuevamente la base de datos. Se conservan frontend, contratos HTTP, módulos, migraciones y respaldos históricos sin importarlos.

## 2. Objetivos de aprendizaje
Prisma ORM 7, persistencia MariaDB, modelo relacional, CRUD asíncrono, seed y prueba de reinicio de Node verificados. Evidencias manuales Postman aún pendientes.

## 3. Fundamentos teóricos
Prisma mapea modelos a tablas y relaciones; las migraciones versionan DDL y el cliente generado efectúa consultas con restricciones reales. Las transacciones evitan viajes parcialmente guardados. El almacenamiento transitorio de la sesión 04 no constituye persistencia de producción.

## 4. Base de datos del proyecto TRAVELIA
MariaDB **10.11.19**, puerto **3306**: conexión SQL/Node correcta; Apache y phpMyAdmin HTTP 200. Registro de arranque actual: `ready for connections`, sin errores Aria ni `mysql.db` en el tramo revisado; esto no demuestra que la causa de corrupción anterior haya desaparecido. Antes de crear `travelia_bd`, no existían ni ésta ni `ecoturismo_db`; después de crearla se comprobaron **cero objetos**. Collation `utf8mb4_unicode_ci` solicitada en `CREATE DATABASE`. No se cambiaron archivos globales de XAMPP. 10 entidades: `usuarios`, `paises`, `ciudades`, `categorias`, `atractivos`, `experiencias`, `platos_tipicos`, `climas`, `viajes`, `itinerarios`. Auxiliares: `tokens_recuperacion` (enlaces de contraseña), `avisos_sitio` (avisos administrativos) y `tramos_viaje` (segmentos de ruta); además `_prisma_migrations` de infraestructura. **15 FK** verificadas en `information_schema`: 11 en primera migración, cuatro en segunda; políticas Restrict, Cascade y SetNull. Enumeraciones: VIAJERO/ADMINISTRADOR y BORRADOR/PLANIFICADO/COMPLETADO. La unicidad, índices, nulos y auditoría constan en `backend/prisma/schema.prisma` y SQL de migraciones.

## 5. Configuración de Prisma ORM 7
`prisma`, `@prisma/client`, `@prisma/adapter-mariadb` **7.10.1**; `dotenv` **16.6.1** instalados sin reinstalar. `backend/prisma.config.ts` carga dotenv, define schema, migrations y seed; generator `prisma-client-js` genera en `backend/generated/prisma/`, datasource `mysql`. No se ejecutó `prisma init` de nuevo.

## 6. Configuración de la conexión
La plantilla `backend/.env.example` señala `travelia_bd` sin credenciales reales; el `.env` privado está excluido de Git. En esta instalación `DB_NAME=DATABASE_NAME=travelia_bd`, `DATABASE_URL` vacía hace que Prisma derive la URL de `DB_*`; el adaptador usa las mismas variables. Una URL no vacía debe apuntar al mismo esquema. El backend requiere `TRAVELIA_PRISMA_BACKEND=true`, `TRAVELIA_PRISMA_CUTOVER_APPROVED=travelia_bd` y `DB_SKIP_CREATE=true`. Nunca publicar contraseña, URL privada ni tokens.

## 7. Diseño del modelo
`Country→City`, `City→Attraction/Experience/Dish/Weather/ItineraryStop`, `Category→Attraction/Experience`, `User→Trip`, `Trip→ItineraryStop`, `Attraction→ItineraryStop` (opcional). Las extensiones de recuperación, administración y segmentos conservan la funcionalidad de sesiones previas. La tabla de clima es 1:1 mediante índice único `id_ciudad`. Datos de prueba meteorológicos **no** se insertaron.

## 8. Migraciones y creación de tablas
`npx prisma validate`: válido; `npx prisma migrate deploy`: aplicadas `20261205170348_init_travelia_schema` y `20261205190000_compatibilidad_funcional`; `npx prisma generate`: cliente 7.10.1; `npx prisma migrate status`: actualizado. El documento propone `migrate dev --name init_travelia_schema` para un proyecto inicial; en una base nueva con migraciones existentes corresponde **deploy** para no duplicar init. phpMyAdmin real, instalación actual: figuras 44–46 en `evidencias/sesion05/`. Prisma Studio en puerto 5555 mostró `travelia_bd`, las tablas y los ocho atractivos: captura real **figura 47**. Prisma Client consultó registros reales mediante `node scripts/show-session05-records.mjs`.

## 9. Conexión de Prisma con Node.js
`backend/src/config/prisma.js`: única instancia compartida PrismaClient con PrismaMariaDb, pool de cinco conexiones, `$connect` y `$disconnect`; fallos de conexión no deben reemplazarse por datos en memoria. `backend/src/database.prisma.js` preserva el contrato funcional de la API y evita iniciar DDL heredado en `travelia_bd`.

## 10. CRUD persistente con Prisma
La versión académica `attractions.service.js`/`attractions.controller.js` sigue existiendo **solo para la sesión 04 en memoria**. En el backend definitivo se montan `attractions.prisma.service.js`, `attractions.prisma.controller.js` y `attractions.prisma.routes.js` bajo `/api/attractions`: `findMany` y `findUnique` incluyen `city`/`category`, `create`, `update` y baja lógica `active:false`; métodos async y autorización administrativa en `business.js`. El controlador devuelve P2002→409, P2003→409, P2025→404; errores inesperados→500 sin detalles internos. Este es el código real que debe citarse en los espacios 10.1/10.2 del informe original; **no** citar el controlador en memoria como implementación persistente. Viajes y paradas usan transacciones y verifican propietario. Los servicios Prisma de countries/cities/dishes/weather/trips se probaron en base aislada; el catálogo, autenticación, avisos, administración y planificador funcionales se probaron por HTTP. No todos los módulos académicos de diagnóstico representan CRUD públicos.

## 11. Pruebas de persistencia con Postman
La colección `TRAVELIA_SESION_05.postman_collection.json` prepara 11.1 POST 201, 11.2 GET 200, 11.3 GET por ID 200, 11.4 PUT 200, 11.5 DELETE lógico 200 y 11.6 POST/GET tras reinicio. **No se ejecutó en Postman Desktop ni existen capturas Postman nuevas.** La prueba automatizada HTTP de aceptación verificó CRUD, roles y conservación del atractivo y viaje tras cerrar/reiniciar normalmente Node, pero borró solo sus propios registros de prueba al concluir. No confundirla con captura Postman. Para reproducir en Postman: obtener `cityId` de Cusco y `categoryId` de Historia mediante SELECT; tras crear personalmente el primer administrador, iniciar sesión con `/api/admin/login`, asignar `adminToken` local, ejecutar la colección en orden, reiniciar backend normalmente antes del GET final y verificar el ID en SQL. Capturar método/URL/estado/JSON sin autorización ni credenciales visibles; no eliminar el catálogo. Limpiar variables de token antes de compartir la colección. Los ejemplos JSON reales constan en el campo `body.raw` de cada petición de la colección.

## 12. Buenas prácticas y consideraciones técnicas
No ejecutar pruebas con limpieza sobre `travelia_bd`; administrador temporal aleatorio solo en suites y eliminado después. Passwords con bcrypt; autenticación JWT, sesiones de admin separadas, autorización por rol/propietario. `npm audit --omit=dev` reportó **4 altas, 1 moderada**: `@prisma/config` y `effect` transitivas de `prisma` 7.10.1, `prisma` directa, `react-router` transitiva y `react-router-dom` directa (6.30.6 instalado según inventario anterior; confirmar versión actual con `npm ls` antes de actualizar). Las recomendaciones de npm implican bajar Prisma a 6.12 o subir Router a 7.18.7; no se aplicaron cambios mayores sin revisión y autorización. No ejecutar `audit fix --force`.

## 13. Actividad práctica en clase
Se sustituyó en la instrucción operativa la creación de `ecoturismo_db` por `CREATE DATABASE IF NOT EXISTS travelia_bd CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`. Se verificó vacía antes de migrar. Se ejecutaron validate/deploy/generate/status/seed sin restaurar SQL antiguo.

## 14. Trabajo autónomo
Seed ejecutado dos veces sin duplicar; recuentos permanentes: países **8**, ciudades **11** (Cusco, Arequipa, Lima y Aguas Calientes entre ellas; cuatro destacadas), categorías **5**, atractivos **8** (Sacsayhuamán, Qorikancha, Machu Picchu, Santa Catalina y cuatro internacionales); experiencias **0**, platos **0**, clima **0**, usuarios **0**, viajes **0**, itinerarios **0**, avisos **0**, tokens **0**, tramos **0**; `_prisma_migrations` **2**. La Montaña de Siete Colores era ejemplo del CRUD temporal, **no** está en el seed definitivo; no se creó sin datos descriptivos comprobados. El frontend mantiene siete regiones de navegación; el seed cubre tres continentes y búsqueda mundial adicional depende de proveedores externos, no equivale a datos iniciales de las siete regiones.

## 15. Evidencias y entregables
`npm run check`, `npm run build`, `git diff --check`: correctos; 71/71 pruebas Node sobre base aislada; suite funcional temporal 16 indicadores verdaderos; aceptación definitiva 11 indicadores verdaderos con limpieza; Playwright lectura 2/4 inicial, **4/4 final** tras marcar cuatro ciudades destacadas con seed. Imágenes 01–39 (32 PNG) y 41–43 son históricas; **44–46 nuevas** son phpMyAdmin auténtico. Respaldo final privado: `C:\Users\UsuarioRed\AppData\Local\Temp\opencode\travelia-private-backup-8Rwq6R\travelia_bd.sql`, **22390 bytes**, SHA-256 `889ddecb4e8c20fd6fe96657cca6469375e39ed1d8c5ac878de78489703b615c`; restauración aislada, conteos de 14 tablas y 15 FK iguales; base temporal eliminada. Hay un respaldo anterior a la actualización de destacados en otra carpeta privada, conservarlo pero no publicarlo. No se realizó reinicio de MariaDB: otros procesos podrían estar usándolo. No hay evidencia nueva del panel XAMPP ni capturas reales de Postman Desktop.

**Nueve entregables:** (1) modelo 10 entidades COMPLETADO; (2) schema COMPLETADO; (3) migraciones COMPLETADO; (4) MariaDB nueva COMPLETADO; (5) Prisma con Node COMPLETADO; (6) CRUD persistente COMPLETADO; (7) Postman **PENDIENTE**; (8) persistencia tras reiniciar Node COMPLETADO por HTTP, captura Postman pendiente; (9) repositorio GitHub **PENDIENTE de autorización**, sin commit ni push.

## 16. Resultado esperado y matriz de las 17 secciones

**Evidencia complementaria:** figura 47 `evidencias/sesion05/47-prisma-studio-tablas-instalacion-nueva.png`, Studio real con tabla `atractivos` y registros iniciales visibles; no es una captura de Postman.

| Sección | Requisito académico | Estado | Evidencia | Observaciones |
|---|---|---|---|---|
| 1 | Presentación | COMPLETADO | Este informe, §1 | Proyecto original conservado |
| 2 | Objetivos | PARCIALMENTE COMPLETADO | §2, pruebas §15 | Falta Postman |
| 3 | Fundamentos | COMPLETADO | §3 | ORM, migraciones, transacciones |
| 4 | Modelo | COMPLETADO | Schema, SQL y 15 FK | 10+3 entidades |
| 5 | Prisma | COMPLETADO | validate/generate | v7.10.1 |
| 6 | MariaDB | COMPLETADO | SQL/Node, puerto 3306 | `.env` privado |
| 7 | Schema | COMPLETADO | `backend/prisma/schema.prisma` | Conserva extensiones |
| 8 | Migraciones | COMPLETADO | migrate status, figuras 44–46 | Dos existentes |
| 9 | Prisma con Node | COMPLETADO | aceptación definitiva | Pool centralizado |
| 10 | CRUD | COMPLETADO | aceptación HTTP y archivos `.prisma.*` | No confundir con sesión 04 |
| 11 | Postman | PENDIENTE | Colección preparada; sin capturas | Requiere ejecución en Desktop |
| 12 | Buenas prácticas | PARCIALMENTE COMPLETADO | §12 y auditoría | Riesgos de dependencias |
| 13 | Actividad práctica | COMPLETADO | CREATE DATABASE, deploy, seed | No `migrate dev` duplicado |
| 14 | Trabajo autónomo | PARCIALMENTE COMPLETADO | seed, servicios, §14 | Experiencias/platos sin seed |
| 15 | Evidencias y entregables | PARCIALMENTE COMPLETADO | índice, §15 | Postman/GitHub pendientes |
| 16 | Resultado esperado | PARCIALMENTE COMPLETADO | §16 | Reinicio MariaDB no realizado |
| 17 | Referencias | COMPLETADO | §17 | Documento original conservado |

La sesión **no está cerrada** hasta capturas Postman, creación privada del administrador permanente y autorización/publicación GitHub. Los reinicios de MariaDB requieren verificar ausencia de otras aplicaciones usuarias; no cerrar `mysqld.exe` por fuerza.

## 17. Referencias y documentación

**Registro de errores posterior a las pruebas:** aparecieron advertencias `Aborted connection ... Got an error reading communication packets` (también en bases de prueba); el servicio seguía activo y una consulta SQL posterior devolvió ocho países. No aparecen errores nuevos de Aria ni `mysql.db` en el tramo consultado. Las advertencias de conexiones abortadas no equivalen a corrupción, pero deben vigilarse; no se ha realizado una comprobación de integridad profunda ni se atribuye con certeza su causa.
Documento académico original `Sesion5_Base_Datos_Prisma_Persistencia_TRAVELIA.docx`; `backend/prisma/schema.prisma`, `backend/prisma/migrations/`, `backend/prisma.config.ts`, `evidencias/sesion05/INDICE_CAPTURAS.md`, documentación de [Prisma 7](https://www.prisma.io/docs/) y [MariaDB](https://mariadb.com/kb/).

## Operación y tareas manuales
Iniciar MySQL desde XAMPP, luego backend desde la raíz con `npm run dev`; Apache para phpMyAdmin. Verificar `/api/health`, detener Node con Ctrl+C, detener MySQL con Stop y finalmente cerrar el panel. Respaldar periódicamente con `node scripts/backup-verify-session05.mjs` desde `backend/` y conservar archivo y SHA-256 **fuera de Git y fuera de la carpeta de datos MariaDB**; restaurar primero en temporal libre y cotejar recuentos/FK, nunca sobre la base activa sin decisión expresa. Evitar apagados bruscos; la causa de corrupción anterior no fue demostrada.

Después de verificar la BD, crear **personalmente** el primer administrador en terminal integrada de VS Code, con contraseña introducida de forma privada:

```powershell
cd backend
$env:TRAVELIA_ADMIN_BOOTSTRAP_CONFIRMED='true'
node scripts/create-first-admin.mjs
Remove-Item Env:TRAVELIA_ADMIN_BOOTSTRAP_CONFIRMED
```

El script exige TTY, base definitiva, bloqueo y ausencia de administrador previo; no sustituye cuentas existentes. Pendientes manuales: capturas de Postman Desktop y, tras revisar `git status`, autorización expresa antes de commit/push. `.env`, respaldos, cliente generado y resultados temporales no deben versionarse.
> **Bloque GeoNames 10/12/2026:** cuenta propia configurada y búsqueda directa paginada disponible, prueba real Cusco PE PPLA. No se modificó la colección Postman ni se generaron capturas Postman Desktop. MariaDB inaccesible; recuentos anteriores y pruebas de persistencia aún requieren repetición con base aislada.
> **Revalidación:** 249 países, 26 ciudades, 13 atractivos, 1 administrador activo y tres migraciones aplicadas. Suite Node 88/88 y Playwright 18/18 con bases aisladas. Script de aceptación adicional falló por espera de navegación y retiró sus datos de prueba; no equivale a una captura Postman. Sesión 05 sigue abierta.
> **Control actual:** 92/92 Node y 18/18 Playwright con bases aisladas, sin contacto real en ese entorno de pruebas. En aplicación normal el contacto sí está configurado y se probaron Wiki/Commons/Overpass con respuestas reales. La aceptación adicional Sesión 05 sigue pendiente; nuevas capturas del navegador turístico no sustituyen Postman Desktop.
