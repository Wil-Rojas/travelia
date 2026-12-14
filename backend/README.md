# TRAVELIA · Backend de la sesión 3

API REST independiente con Node.js 22.13+, Express 4 y MySQL/MariaDB. Este repositorio contiene solamente el servidor: no requiere instalar ni ejecutar una aplicación web para levantar sus endpoints. Las rutas `/api/test/*` son **diagnósticos académicos**, no implementaciones CRUD de trece dominios.

## Instalación y configuración

Desde la raíz de **esta entrega** (donde están `package.json` y `src/`):

```sh
npm install
```

Inicia MariaDB/MySQL en XAMPP o configura una instancia autorizada. Copia `.env.example` a `.env` **solo si todavía no existe** y edita el archivo privado con `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` y un `JWT_SECRET` largo y aleatorio. La definitiva es **`travelia_bd`** con `TRAVELIA_PRISMA_BACKEND=true`, `TRAVELIA_PRISMA_CUTOVER_APPROVED=travelia_bd` y `DB_SKIP_CREATE=true`; `ecoturismo_db` se conserva intacta. `DATABASE_NAME` debe coincidir con `DB_NAME` y `DATABASE_URL` vacío usa DB_*. `CLIENT_URL` controla CORS y enlaces. Si XAMPP falla por Aria, no reparar archivos compartidos ni borrar bases sin autorización. La plantilla **no contiene secretos**.

Para una base preexistente sin permiso de creación usa `DB_SKIP_CREATE=true` (no desactiva migraciones); para una base remota TLS usa `DB_SSL_CA_PATH` con un certificado privado montado fuera del repositorio. El arranque normal crea esquema, ejecuta migraciones aditivas y siembra destinos de muestra: **no lo ejecutes sobre datos existentes únicamente para diagnosticar**. `npm run db:check` consulta la base con SELECT, sin DDL. Para comprobar solamente HTTP sin MySQL puedes definir temporalmente `TRAVELIA_HTTP_ONLY=true`; en ese modo no hay rutas funcionales de negocio.

## Arranque

```sh
npm run dev     # Nodemon (desarrollo)
npm start       # Node sin monitor
```

Por defecto escucha en `http://localhost:4000`: `GET /`, `GET /api/health`, `GET /api/countries`. Las rutas de negocio existentes (registro/login, recuperación SMTP, destinos, lugares, clima, fotos, viajes y administración) continúan en `src/business.js` y sus servicios. `/api/test/{auth,users,countries,cities,categories,attractions,experiences,dishes,weather,trips,itineraries,favorites,admin}` devuelve HTTP 200 con `{success,module,message,mode:"test"}` **solo en desarrollo**, sin consultar ni escribir datos de negocio. `src/app.js` configura HTTP, CORS y errores; `src/routes/index.js` monta los routers; cada una de las trece carpetas de `src/modules/` contiene ruta, controlador y servicio. Los módulos funcionales existentes se migrarán progresivamente sin simular CRUD no implementado.

La colección `TRAVELIA_SESION_03.postman_collection.json` (en la raíz de esta entrega) contiene GET públicos sin autenticación ni claves. Si se omiten claves de OpenWeather, OpenRouteService o Unsplash, sus integraciones muestran indisponibilidad o respaldo **DEMO** explícito; los servicios externos pueden fallar o no devolver resultados. El correo de recuperación necesita un SMTP privado configurado: **nunca uses `npm run mail:test` con destinatarios reales como parte de las pruebas automatizadas**.

## Pruebas seguras

```sh
npm run check           # sintaxis, no accede a MySQL
npm run db:check        # SELECT sobre la base configurada; no imprime registros
npm run test:isolated   # pruebas de escritura en base temporal local exclusiva
```

`npm run test:isolated` requiere permisos locales CREATE/DROP DATABASE. Crea una base `travelia_s03_*` aleatoria, configura JWT efímero y SMTP de prueba en `127.0.0.1:4026`, comprueba **ambos** arranques (`npm run dev`, `npm start`) con salud, países y 13 rutas académicas, ejecuta `npm test` con las pruebas de negocio y migración, y elimina solo la base que creó incluso si una prueba falla. **No uses `npm test` directamente contra una base existente**: el script exige la base temporal confirmada. Las pruebas de migración generan además bases de prueba independientes; nunca se usa la base real para operaciones de escritura. Una prueba exclusiva de geometría de la interfaz no forma parte de esta entrega de servidor.

El diagnóstico seguro sobre una BD existente es `npm run db:check`; el arranque con `TRAVELIA_READ_ONLY=true` omite DDL y siembra, pero no sustituye a un usuario SQL limitado a SELECT. No se garantiza entrega real de SMTP, disponibilidad de Photon ni compatibilidad MySQL 8 sin verificarlas en ese entorno.

## SQL y privacidad

- `database/ecoturismo.sql`: esquema InnoDB y ocho destinos públicos de ejemplo (`INSERT IGNORE`); **sin usuarios, correos ni viajes reales**.
- `database/migrations/20261028_admin_recovery.sql`: DDL reentrante para rol/estado, avisos y tokens; copia tokens **solo al ejecutarse localmente** desde una tabla previa, no incluye filas reales en el archivo.
- El servidor también define tablas/semillas en `src/database.js` y migraciones en `src/migrations.js`. Importar SQL manualmente no es obligatorio en una base nueva.

No se publica el SQL heredado `sql/phpmyadmin.sql`: contiene una actualización asociada a una cuenta particular y no es necesario para arrancar. Tampoco se publican `.env`, certificados, respaldos, datos privados ni `node_modules`. Revisa cambios y permisos antes de cualquier despliegue; usa HTTPS, secretos seguros y una cuenta SQL de privilegios mínimos.
