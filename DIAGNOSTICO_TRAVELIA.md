# Diagnóstico técnico del proyecto actual y preparación para TRAVELIA

**Fecha de revisión:** 2 de diciembre de 2026. **Alcance:** árbol activo del repositorio y configuración/documentación; inspección estática, `npm run check`, `npm ls --depth=0 --workspaces` y `npm run db:check` (solo lectura). **No se modificó código, datos ni esquema.** Rutas relativas a la raíz `EcoTurismo_Inteligente_Web/`. Este documento no incluye valores de `.env`, credenciales, hashes, tokens ni datos personales. «Implementado» significa presente en el código; no equivale a una prueba funcional actual salvo que se indique expresamente.

## 1. Información general y estado

- **Nombre actual:** EcoTurismo Inteligente (`package.json`, `frontend/index.html`, `README.md`). **TRAVELIA** es el nombre futuro propuesto, no el nombre aplicado al software.
- **Propósito:** explorar un catálogo peruano y buscar lugares mundiales, consultar fotos y clima, ordenar paradas, estimar/calcular recorridos y guardar viajes personales. Existe administración de usuarios y avisos (`frontend/src/pages/`, `backend/src/`).
- **Tecnologías:** JavaScript ES modules; React 18 + Vite 6 + React Router 6 + Leaflet/React-Leaflet, CSS; Node.js (requisito `>=22.13.0`), Express 4, `mysql2`/MySQL o MariaDB, `bcryptjs`, `jsonwebtoken`, `nodemailer`, `cors`, `dotenv`; pruebas con `node:test` y Playwright. En el equipo de la revisión anterior se observó Node 24, pero no se presupone versión instalada en otros equipos.
- **Arquitectura:** monorepo npm workspaces (`backend`, `frontend`). SPA React → `frontend/src/api.js` (Fetch REST JSON) → Vite proxy en desarrollo / URL absoluta en preview → API Express → SQL parametrizado con `mysql2/promise` → MariaDB/MySQL. Integraciones externas ejecutadas por backend. No hay Prisma, Zod, Swagger/OpenAPI, Jest, Supertest ni colección Postman en el árbol activo. No hay controladores/servicios/repositorios separados de forma homogénea: `backend/src/server.js` reúne muchas rutas, validación y lógica; `database.js` une conexión, DDL, semilla y consultas. `admin.js` sí utiliza `Router` modular.
- **Estado:** aplicación local académica ya avanzada, no un backend vacío de sesión 3. `npm run check` pasó; `npm run db:check` pasó en una MariaDB **10.4.32** accesible en el momento de esta revisión, con tablas esperadas en InnoDB y relaciones comprobadas. Los conteos y registros reales no se reproducen aquí. La falla previa de arranque al no estar escuchando MySQL muestra que iniciar XAMPP sigue siendo prerrequisito; disponibilidad futura no garantizada. `README.md`, `ADMINISTRACION.md` y `VERIFICACION.md` contienen resultados históricos de pruebas; **no se volvieron a ejecutar hoy** backend test, Playwright, build, SMTP ni APIs remotas.

## 2. Estructura completa del árbol activo propio

Se enumeran archivos fuente, configuración, documentación y activos originales; se excluyen `.git/`, `node_modules/`, `frontend/dist/`, `test-results/`, datos de `backend/data/`, secretos `.env` y contenido de copias históricas. `package-lock.json` se señala sin expandirlo: es el lockfile de dependencias, no código propio. `backend/.env.example` existe localmente **sin seguimiento Git al revisar**; no confundir con el `.env` privado ignorado. `backups/` está ignorado y contiene instantáneas históricas y volcados SQL: no es la aplicación activa y **no se inspeccionaron sus contenidos**; se omite del árbol para no exponer posibles datos privados. `backend/data/` contiene restos SQLite ignorados, no la base usada por la aplicación actual.

```text
EcoTurismo_Inteligente_Web/
├── .gitignore
├── ADMINISTRACION.md
├── DIAGNOSTICO_TRAVELIA.md              (este diagnóstico)
├── README.md
├── VERIFICACION.md
├── iniciar-windows.bat
├── package.json
├── package-lock.json                    (lockfile generado)
├── playwright.config.js
├── imagenes/
│   └── logo.png                         (logo adicional fuera de public)
├── scripts/
│   └── dev.mjs                          (lanza ambos workspaces)
├── tests/
│   └── e2e/
│       ├── admin.spec.js
│       └── app.spec.js
├── backend/
│   ├── .gitignore
│   ├── .env.example                      (plantilla local, no versionada al revisar)
│   ├── package.json
│   ├── database/
│   │   ├── ecoturismo.sql
│   │   └── migrations/
│   │       └── 20261028_admin_recovery.sql
│   ├── sql/
│   │   └── phpmyadmin.sql
│   ├── scripts/
│   │   ├── check-database.js
│   │   ├── verify-integrations.js
│   │   └── verify-mail.js
│   ├── src/
│   │   ├── admin.js
│   │   ├── adminDatabase.js
│   │   ├── adminSessions.js
│   │   ├── database.js
│   │   ├── integrations.js
│   │   ├── migrations.js
│   │   ├── passwordReset.js
│   │   ├── places.js
│   │   ├── rateLimit.js
│   │   └── server.js
│   └── test/
│       ├── admin.test.js
│       ├── adminSessions.test.js
│       ├── api.test.js
│       ├── data.test.js
│       ├── databaseConnection.test.js
│       ├── integrations.test.js
│       ├── mail.test.js
│       ├── migrations.test.js
│       └── security.test.js
└── frontend/
    ├── .env.example
    ├── .gitignore
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── public/
    │   ├── fonts/
    │   │   ├── OFL.txt
    │   │   ├── montserrat-latin-ext.woff2
    │   │   └── montserrat-latin.woff2
    │   └── images/
    │       ├── auth-portrait.webp
    │       ├── ceviche.webp
    │       ├── destination-fallback.svg
    │       ├── hero-andes.webp
    │       ├── hero-mountains.png
    │       ├── logo.png
    │       ├── weaving.webp
    │       └── destinations/
    │           ├── arequipa.webp, arequipa-card.webp, arequipa-2.webp, arequipa-3.webp, arequipa-4.webp
    │           ├── cusco.webp, cusco-card.webp, cusco-2.webp, cusco-3.webp, cusco-4.webp
    │           ├── huaraz.webp, huaraz-card.webp, huaraz-2.webp, huaraz-3.webp, huaraz-4.webp
    │           ├── lago-titicaca.webp, lago-titicaca-card.webp, lago-titicaca-2.webp, lago-titicaca-3.webp, lago-titicaca-4.webp
    │           ├── lima.webp, lima-card.webp, lima-2.webp, lima-3.webp
    │           ├── machu-picchu.webp, machu-picchu-card.webp, machu-picchu-2.webp, machu-picchu-3.webp, machu-picchu-4.webp
    │           ├── paracas.webp, paracas-card.webp, paracas-2.webp, paracas-3.webp, paracas-4.webp
    │           └── valle-sagrado.webp, valle-sagrado-card.webp, valle-sagrado-2.webp, valle-sagrado-3.webp, valle-sagrado-4.webp
    └── src/
        ├── App.jsx
        ├── api.js
        ├── main.jsx
        ├── styles.css
        ├── tourism.css
        ├── components/
        │   ├── AdminLayout.jsx
        │   ├── Common.jsx
        │   ├── PlaceAutocomplete.jsx
        │   ├── RouteMap.jsx
        │   ├── RouteSketch.jsx
        │   └── SiteNotices.jsx
        ├── context/
        │   ├── AdminAuthContext.jsx
        │   └── AuthContext.jsx
        ├── data/
        │   ├── airGeometry.js
        │   ├── destinationPhotos.js
        │   └── media.js
        └── pages/
            ├── AdminLogin.jsx
            ├── AdminPanel.jsx
            ├── AuthPage.jsx
            ├── Destination.jsx
            ├── Explore.jsx
            ├── Home.jsx
            ├── PasswordRecovery.jsx
            ├── Planner.jsx
            ├── SavedTrips.jsx
            └── admin.css
```

**Responsabilidad por directorio:** raíz = coordinación, documentación, E2E y arranque Windows; `frontend/public` = recursos visuales/fuentes; `frontend/src/components` = piezas reutilizables, autocompletado y mapas; `frontend/src/context` = estados globales de autenticación separados; `frontend/src/data` = metadatos fotográficos, hook de fotos y geometría aérea (no una base de datos JSON); `frontend/src/pages` = vistas; `backend/src` = HTTP, SQL, migraciones, integraciones y seguridad; `backend/database` = esquema importable + migración; `backend/sql` = esquema alternativo de phpMyAdmin; `backend/scripts` = verificaciones; `backend/test` y `tests/e2e` = pruebas. `imagenes/logo.png` no es el logo servido por Vite: el utilizado está en `frontend/public/images/logo.png`.

## 3. Frontend

### Dependencias y presentación

`frontend/package.json`: rangos declarados `react ^18.3.1`, `react-dom ^18.3.1`, `react-router-dom ^6.28.0`, `leaflet ^1.9.4`, `react-leaflet ^4.2.1`, `lucide-react ^0.468.0`; desarrollo `vite ^6.0.5`, `@vitejs/plugin-react ^4.3.4`. **Resolución instalada observada:** React/DOM 18.3.1, Router 6.30.6, Leaflet 1.9.4, React-Leaflet 4.2.1, Lucide 0.468.0, Vite 6.4.5, plugin React 4.7.0. No hay Axios, Redux, Zustand ni una biblioteca de formularios.

`frontend/src/main.jsx` monta `React.StrictMode` → `BrowserRouter` → `AuthProvider` → `App`. `frontend/src/App.jsx` define los dos layouts (público con barra, avisos y footer; administrativo independiente); navegación con `Link`, `NavLink`, `Routes`, `Outlet`, `Navigate` y query/hash. Rutas:

| URL | Vista | Alcance |
|---|---|---|
| `/` | `pages/Home.jsx` | Hero, buscador, destacados, experiencias, gastronomía editorial, sostenibilidad. |
| `/explorar` | `pages/Explore.jsx` | Resultados y filtros por búsqueda/categoría/país/ciudad disponible. |
| `/destinos/:id` | `pages/Destination.jsx` | Ficha, clima, fotos, relacionados y enlace al planificador. |
| `/planificar` | `pages/Planner.jsx` | Borrador, paradas, cálculo, mapa, edición/guardado. |
| `/mis-viajes` | `pages/SavedTrips.jsx` | Lista propia, duplicación y eliminación. |
| `/acceso` | `pages/AuthPage.jsx` | Login y registro en pestañas. |
| `/recuperar-contrasena`, `/restablecer-contrasena` | `pages/PasswordRecovery.jsx` | Correo y formulario de nueva contraseña. |
| `/admin/login`, `/admin` | `pages/AdminLogin.jsx`, `pages/AdminPanel.jsx` | Entrada y panel con dashboard, usuarios y avisos. |
| otras | `App.jsx` | Mensaje 404 SPA. |

`/#experiencias` es **ancla de Home**, no página ni catálogo de experiencias. `frontend/src/components/Common.jsx` exporta `DestinationImage`, `DestinationCard`, `DestinationTile`, `SectionHeading`, `ApiNotice`, `EmptyState`, `placeLabel`; `PlaceAutocomplete.jsx` es un combobox con navegación teclado, debounce y caché; `RouteMap.jsx` usa teselas OpenStreetMap y polilínea; `RouteSketch.jsx` define un SVG alternativo **no importado por la vista actual**; `SiteNotices.jsx` carga avisos públicos; `AdminLayout.jsx` aísla visualmente el panel.

**Formularios y estado:** búsqueda Home/Explore; login/registro, solicitud/restablecimiento de contraseña, autocomplete y fechas/título/transporte/paradas del planificador, búsqueda/activación de usuarios y edición de avisos. `useState`, `useEffect`, `useMemo`, `useRef`; parámetros URL para filtros, edición y selección; `AuthContext.jsx` persiste el JWT normal en `localStorage` bajo `eco_token` y lo verifica con `/auth/me`; `Planner.jsx` guarda borradores `eco_planner_draft`/`eco_pending_draft` en `sessionStorage`; `AdminAuthContext.jsx` mantiene el token administrativo **solo en memoria** y controla 15 min de inactividad. Las respuestas/fotos y sugerencias tienen cachés en memoria (`data/destinationPhotos.js`, `components/PlaceAutocomplete.jsx`). No hay favoritos persistidos.

**Diseño:** `styles.css` define variables, tipografía Montserrat local (licencia en `public/fonts/OFL.txt`), títulos Georgia, paleta bosque/terracota/blanco, tarjetas, formularios, mapa, estados y media queries; `tourism.css` compone hero, experiencias, destinos y ajustes responsive; `pages/admin.css` define shell/tablas del panel. Identidad visual, textos y metadatos actuales en `App.jsx`, `Home.jsx`, `AuthPage.jsx`, `index.html`, `scripts/dev.mjs`, `passwordReset.js` aún dicen EcoTurismo. No renombrar ciegamente rutas, IDs de destinos, nombres de base ni claves de almacenamiento al pasar a TRAVELIA.

## 4. Backend: arranque, capas y endpoints

**Sí existe:** `backend/src/server.js` crea Express y escucha en `PORT` (por defecto 4000); `backend/package.json` usa `node --watch src/server.js` para desarrollo y `node src/server.js` para inicio normal. Vite sirve en 5173 y hace proxy `/api` a 4000 (`frontend/vite.config.js`); E2E usa backend 4005, frontend 5175 y SMTP local 4026 (`playwright.config.js`). MySQL suele estar en 3306 pero depende de `DB_PORT`; Apache/phpMyAdmin no son backend HTTP de la app.

**Orden importante:** `server.js` importa `database.js` estáticamente; este conecta al iniciar, crea la base salvo `DB_SKIP_CREATE`, verifica acceso al pool, crea tablas, migra y siembra ocho destinos **antes de** `app.listen`. Si la base está apagada, HTTP no arranca. `DB_SKIP_CREATE=true` solo omite `CREATE DATABASE`, no conexión ni migraciones. Extracto seguro de `backend/src/database.js`:

```js
admin = await mysql.createConnection(connectionConfig);
await admin.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
// Más adelante: await pool.query('SELECT 1'); await migrate(pool, DB_NAME);
```

| Método | Endpoint propio | Implementación y protección |
|---|---|---|
| GET | `/api/health`, `/api/integrations/status` | `server.js`: salud del proceso ya conectado; estado de configuración, **no** prueba en vivo de terceros. |
| GET | `/api/countries` | `server.js` + `places.js`: códigos ISO y nombres mediante `Intl.DisplayNames`. |
| GET | `/api/places?search=` | `server.js`: mezcla SQL + Photon + geocoding OpenWeather, sugerencia firmada para persistir. |
| GET | `/api/destinations?search=&category=&country=&city=&includeExternal=` | `server.js` + `database.js`: catálogo/filtros; búsqueda mundial puede guardar resultados externos en la BD. |
| GET | `/api/destinations/:id` | Detalle SQL. |
| POST | `/api/destinations/ensure` | Verifica `proof` firmado y guarda destino externo, público pero no acepta coordenadas libres sin firma válida. |
| POST | `/api/auth/register`, `/api/auth/login` | Registro y login de viajero; límite por IP; bcrypt + JWT. |
| GET | `/api/auth/me` | JWT de viajero y consulta de estado/versión en BD. |
| POST | `/api/auth/forgot-password`, `/api/auth/reset-password` | Solicitud SMTP y consumo único del token; límites por IP. |
| GET | `/api/notices` | Avisos publicados, público. |
| GET, POST | `/api/trips` | Listar/crear viajes propios con JWT. |
| GET, PUT, DELETE | `/api/trips/:id` | Leer/editar/eliminar viaje propio con JWT. |
| POST | `/api/trips/:id/duplicate` | Duplicar viaje propio con JWT. |
| POST | `/api/routes` | Ruta calculada por ORS, respaldo DEMO o conexión aérea orientativa. |
| GET | `/api/weather?lat=&lon=` | Clima/forecast o indisponibilidad, nunca clima inventado. |
| GET | `/api/photos?name=&region=&country=&type=&limit=` | Buscar fotos Unsplash o indicar fallback; admite `query` legado. |
| POST | `/api/photos/:id/download` | Notificación de descarga a Unsplash. |
| POST | `/api/admin/login`, `/api/admin/logout`, `/api/admin/activity` | `admin.js`: sesión opaca, revocación y actividad; `activity` autenticada. |
| GET | `/api/admin/me`, `/api/admin/stats`, `/api/admin/users?page=&search=`, `/api/admin/notices?page=` | Sesión admin + rol/estado/versión consultados en BD; totales, usuarios, avisos. |
| PATCH | `/api/admin/users/:id/active` | Activación/desactivación; no autoriza cambiar roles. |
| POST, PUT | `/api/admin/notices`, `/api/admin/notices/:id` | Crear/editar/publicar/retirar avisos. |

**Middleware/organización:** `server.js` configura `cors` con `CLIENT_URL` y orígenes localhost en desarrollo, `express.json({limit:'100kb'})`, no-cache y `nosniff` para `/api`, wrapper `route` para rechazos async (Express 4), middleware `auth` que comprueba JWT + BD, límites por IP en `rateLimit.js`, 404 y error handler genérico. `admin.js` encapsula Router administrativo y middleware de sesión; `adminSessions.js` mantiene hashes de tokens efímeros, caducidad por inactividad y edad máxima; `adminDatabase.js` concentra SQL del panel. `passwordReset.js` construye mail y verifica SMTP; `integrations.js` implementa acceso/caché/fallback para proveedores; `places.js` geocodificación; `migrations.js` DDL reentrante. **Pendiente de arquitectura:** separación formal de controladores, servicios, esquemas y repositorios; documentación OpenAPI; validación declarativa Zod. No prometer funciones que no figuran en las rutas.

## 5. Datos, modelos, relaciones y procedencia

**Fuente principal:** `backend/src/database.js` y `backend/database/ecoturismo.sql` definen base relacional y siembran ocho destinos iniciales: `machu-picchu`, `cusco`, `valle-sagrado`, `arequipa`, `lago-titicaca`, `paracas`, `huaraz`, `lima`. `frontend/src/data/media.js` registra metadatos de imágenes locales para esos IDs, se sirven desde `frontend/public/images/` y no constituyen una tabla de lugares. `Home.jsx` contiene copys de cuatro experiencias y sección gastronómica editorial; no existe `destinos.json` ni catálogo turístico completo en JSON. `backend/sql/phpmyadmin.sql` es un esquema alternativo **solo de estructura y con diferencias respecto del actual** (p. ej., su `CHECK` de transporte inicial no incluye `flight` y no incluye toda la metadata de destinos): no importarlo como reemplazo del esquema operativo. `backend/database/migrations/20261028_admin_recovery.sql` soporta estructura de admin/recuperación. `backend/src/migrations.js` registra versiones en `schema_migrations`. Una tabla heredada `password_resets` puede existir en la BD real; no es la tabla activa de recuperación.

| Entidad SQL | Atributos representativos | Relación/uso |
|---|---|---|
| `users` | `id` UUID texto, `name`, `email` único, `password_hash`, `auth_version`, `role`, `is_active`, `created_at` | 1:N `trips`; 1:N `password_reset_tokens`. |
| `destinations` | `id` texto, `name`, `region`, `country`, `lat`, `lon`, `category`, `description`, `duration`, `altitude`, `highlights_json`, `photo_url`, `featured`, `provider`, `place_type`, `country_code`, `city` | 1:N `trip_stops`; catálogo + lugares geocodificados. |
| `trips` | `id`, `user_id`, `title`, `start_date`, `end_date`, `transport_mode`, `status`, `route_source`, `route_geometry_json`, `route_total_km`, `route_total_minutes`, `route_calculated_at`, timestamps | N:1 usuario; 1:N paradas y tramos, borrado en cascada. |
| `trip_stops` | `id`, `trip_id`, `destination_id`, `position`, `visit_date`, `duration_min`, `notes` | N:1 viaje y destino; posición única por viaje. |
| `trip_segments` | `id`, `trip_id`, `origin_stop_id`, `destination_stop_id`, `position`, `transport_mode`, `estimated_distance_km`, `estimated_minutes`, `is_demo` | N:1 viaje; 2 FK a paradas. |
| `password_reset_tokens` | `id`, `user_id`, `token_hash`, `expires_at`, `used_at`, `created_at` | N:1 usuario, hash y caducidad en BD. |
| `site_notices` | `id`, `title`, `content`, `is_active`, timestamps | Avisos del panel, los activos son públicos. |
| `schema_migrations` | `id`, `applied_at` | Registro de migraciones, no entidad turística. |

Las respuestas mundiales proceden de Photon/OSM y opcionalmente OpenWeather; `/api/places` las presenta sin guardarlas, `/api/destinations/ensure` las persiste al elegirlas; `/api/destinations` también inserta resultados externos encontrados durante la búsqueda. Los lugares externos reciben una **descripción genérica declarada** y duración «Por definir»: ubicación/proveedor reales no implican datos turísticos verificados (`backend/src/database.js`). Fotos del catálogo están en activos propios con créditos; fotos de otros lugares son **referencias** de Unsplash, no prueba de identidad exacta. Teselas OSM se cargan desde el navegador. `localStorage` guarda el JWT (no el catálogo); `sessionStorage` guarda borradores (no viajes definitivos). Los mapas y estimaciones aéreas incluyen geometría calculada en JS, no inventario de vuelos.

## 6. Matriz de módulos: implementado / simulado / pendiente

| Módulo | Estado y archivos exactos | Real frente a simulado; faltantes |
|---|---|---|
| Inicio | **Implementado**: `frontend/src/pages/Home.jsx`, `components/Common.jsx`, `data/media.js`, `backend/src/database.js`. | Destacados consultados por `/destinations`; copy hero y experiencias editorial estático. Pendiente solo si TRAVELIA requiere inicio/CMS dinámico o rebranding. |
| Usuarios | **Implementado parcial**: `backend/src/database.js`, `server.js`, `adminDatabase.js`, `frontend/src/context/AuthContext.jsx`, `pages/AdminPanel.jsx`. | Cuenta real SQL; panel lista/activa/desactiva. No hay perfil editable, favoritos ni eliminación de usuarios desde panel. |
| Registro e inicio de sesión | **Implementado**: `pages/AuthPage.jsx`, `pages/PasswordRecovery.jsx`, `context/AuthContext.jsx`, `backend/src/server.js`, `passwordReset.js`, `database.js`. | JWT de viajero, bcrypt, restablecimiento con token único y SMTP si configurado; sin SMTP la API devuelve 503, no se simula entrega. Entrega de Gmail real **no verificada hoy**. |
| Países | **Implementado como filtro/búsqueda**, no entidad administrable: `pages/Explore.jsx`, `backend/src/places.js`, `integrations.js`, `server.js`. | Lista ISO generada con `Intl`, búsqueda Photon y filtro; no hay tabla `countries`, CRUD ni cobertura exhaustiva. |
| Ciudades | **Implementado como búsqueda/geocodificación**: `components/PlaceAutocomplete.jsx`, `backend/src/places.js`, `integrations.js`, `database.js`. | Photon y opcional OpenWeather; selección firmada persiste destino; sin proveedor externo la cobertura se limita a registros locales. No hay entidad `cities` independiente ni gestión administrativa. |
| Destinos y atractivos | **Implementado parcial**: `pages/Explore.jsx`, `pages/Destination.jsx`, `backend/src/database.js`, `places.js`, `frontend/src/data/media.js`. | Ocho fichas locales y lugares externos disponibles; algunos textos externos genéricos, fotos remotas de referencia; no existe CRUD de atractivos en panel ni validación de horarios/tarifas. |
| Experiencias | **Presentación/categorización, no módulo transaccional**: `pages/Home.jsx` (`experienceCopy`), `App.jsx` (`/#experiencias`), `data/media.js`. | Cuatro tarjetas estáticas llevan a filtros de destinos. No entidad, reservas ni fichas de experiencia. |
| Gastronomía | **Sección editorial estática**: `pages/Home.jsx`, `data/media.js`, `public/images/ceviche.webp`. | Texto y enlace a Lima; no restaurantes, menús, platos administrables, reservas ni endpoints propios. |
| Clima | **Implementado condicional**: `pages/Destination.jsx`, `backend/src/integrations.js`, `server.js`. | Actual + previsión de OpenWeather si API configurada/disponible; sin ella se indica indisponibilidad, no meteorología DEMO. Consulta en vivo no repetida hoy. |
| Categorías | **Filtro implementado, catálogo de categorías ausente**: `pages/Explore.jsx`, `pages/Home.jsx`, `backend/src/places.js`, `database.js`. | Array de tabs y campo texto `destinations.category`; categorías externas derivadas del tipo OSM. No tabla ni CRUD de categorías. |
| Favoritos | **No implementado**: no ruta en `App.jsx` ni tabla/endpoints en `database.js`/`server.js`. | Diseñar persistencia y UI en una fase posterior; no confundir con destinos destacados (`featured`). |
| Planificador de viajes | **Implementado**: `pages/Planner.jsx`, `components/PlaceAutocomplete.jsx`, `RouteMap.jsx`, `data/airGeometry.js`, `backend/src/integrations.js`, `server.js`. | Fecha, título, hasta 10 paradas, 4 modos, borrador, mapa y cálculo; ORS real si responde, fallback geométrico **DEMO** etiquetado, vuelo solo distancia geodésica/arcos ilustrativos sin horarios/precios/duración. |
| Itinerarios | **Implementado en viajes**: `pages/Planner.jsx`, `backend/src/database.js` (`writeTrip`, `readTrip`), `server.js`. | Guarda orden, fechas, segmentos y geometría/fuente; datos `notes`/`duration_min` están en SQL/payload, pero no se observa formulario de edición de notas ni duración por parada en la UI actual. |
| Mis viajes | **Implementado**: `pages/SavedTrips.jsx`, `pages/Planner.jsx`, `backend/src/database.js`, `server.js`. | Listar, guardar, editar, duplicar y eliminar viajes del propietario. Requiere backend/BD disponibles. |
| Panel administrativo | **Implementado parcial**: `pages/AdminLogin.jsx`, `pages/AdminPanel.jsx`, `components/AdminLayout.jsx`, `context/AdminAuthContext.jsx`, `backend/src/admin.js`, `adminDatabase.js`, `adminSessions.js`. | Totales reales, usuarios activos/inactivos y avisos. Token admin opaco en memoria, no JWT; sin alta de admins en UI, edición de destinos, gestión de experiencias/gastronomía, auditoría o ajustes de integraciones. |

## 7. APIs, seguridad, HTTP y configuración de entorno

`frontend/src/api.js` implementa Fetch (no Axios): en desarrollo URL relativa `/api` mediante proxy Vite; en preview/compilación predetermina URL de backend local, sustituible con `VITE_API_URL`. Serializa JSON, agrega `Authorization: Bearer` solo si se entrega token, admite AbortController, maneja 204/error y no inserta secretos externos. Ejemplo:

```js
const API=(import.meta.env.VITE_API_URL || (import.meta.env.DEV?'':'http://localhost:4000')).replace(/\/$/,'');
// fetch(`${API}/api${path}`, {method, signal, headers: {Authorization: `Bearer ${token}`}, ...})
```

**Proveedores consumidos por el backend (`backend/src/integrations.js`, `places.js`):**

| Proveedor | Solicitud saliente | Finalidad / límite |
|---|---|---|
| Photon / OSM | `GET https://photon.komoot.io/api/?q=...&limit=12&lang=en[&countrycode=...]` | Sugerencias de países, ciudades y lugares sin clave; cobertura/servicio público no garantizados. |
| OpenWeather Geocoding | `GET https://api.openweathermap.org/geo/1.0/direct?q=...&limit=5&appid=...` | Ciudades opcionales, clave solo servidor. |
| OpenWeather | `GET https://api.openweathermap.org/data/2.5/weather?...` y `/data/2.5/forecast?...` | Condiciones + previsión, clave solo servidor. Íconos `https://openweathermap.org/img/wn/...` desde navegador. |
| OpenRouteService | `POST https://api.openrouteservice.org/v2/directions/{driving-car|foot-walking|cycling-regular}/geojson` | Tramos/ruta vial; sin éxito devuelve DEMO local. |
| Unsplash | `GET https://api.unsplash.com/search/photos?...`; `GET /photos/:id/download` | Imágenes referenciales y evento de descarga; fotos estáticas locales tienen atribución propia. |
| OpenStreetMap tiles | `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png` | `frontend/src/components/RouteMap.jsx` las consulta **directamente desde el navegador**, no a través de Express. |
| SMTP (configurable) | `nodemailer` desde `backend/src/passwordReset.js` | Correo de recuperación; no es API HTTP ni se afirma entrega real actual. |

`integrations.js` usa Fetch nativo Node, timeout 10 s, caché temporal en proceso, cola para geocoding y pausa temporal en 429. En despliegue múltiple estas memorias no son compartidas. JWT de viajero firmado con `JWT_SECRET` o secreto aleatorio en desarrollo (`server.js`); `JWT_SECRET` de al menos 32 caracteres obligatorio en producción. Registro fuerza rol `user`. Sesión admin aleatoria independiente con hash en memoria; reinicio o recarga invalida acceso del panel (`adminSessions.js`, `AdminAuthContext.jsx`). `cors` controla origen; no hay cookies de sesión. `localStorage` con token normal supone riesgo de robo ante XSS, aunque React escapa texto y el backend limita entradas; revisar CSP/seguridad antes de Internet.

**Solo nombres de variables (no se documentan valores del entorno real):**

- `backend/.env.example`, `backend/src/server.js`, `database.js`, `integrations.js`, `passwordReset.js`: `PORT`, `CLIENT_URL`, `NODE_ENV`, `JWT_SECRET`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SKIP_CREATE`, `DB_SSL_CA_PATH`, `OPENROUTESERVICE_API_KEY`, `OPENWEATHER_API_KEY`, `UNSPLASH_ACCESS_KEY`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_PASSWORD` (alias), `SMTP_FROM`, `SMTP_TEST_TO`, `SMTP_REQUIRE_TLS` (opcional reconocido en código).
- `frontend/.env.example`, `frontend/src/api.js`: `VITE_API_URL`; **solo variables `VITE_` son públicas en Vite; nunca poner claves externas allí**.
- `frontend/vite.config.js`, `playwright.config.js`: `API_PROXY_TARGET` (proxy de desarrollo/ensayo).
- Las variables privadas del equipo no se leyeron ni copiaron a este informe; `.env.example` es una plantilla, no confirmación de disponibilidad de servicios.

## 8. Configuración, instalación, Git, despliegue y pruebas

- `package.json` raíz: workspaces `backend`, `frontend`; `npm install` desde raíz, `npm run dev` (ambos), `npm run build` (Vite), `npm run test` (`node --test` backend), `npm run check` (sintaxis), `npm run test:e2e` (Playwright), `npm run verify:integrations`, `npm run db:check`, `npm run mail:verify`, `npm run mail:test`. Requisito Node `>=22.13.0`; dependencia dev Playwright `^1.64.1` (instalada 1.64.1).
- `backend/package.json`: `dev` con `node --watch` (**no Nodemon**), `start`, `check`, `test`, `verify:integrations`, `db:check`, `mail:verify`, `mail:test`. Rangos: bcryptjs `^2.4.3`, cors `^2.8.5`, dotenv `^16.4.7`, express `^4.21.2`, jsonwebtoken `^9.0.2`, mysql2 `^3.24.6`, nodemailer `^10.2.1`; dev smtp-server `^3.21.1`. Versiones instaladas observadas: 2.4.3, 2.8.6, 16.6.1, 4.22.3, 9.0.3, 3.24.6, 10.2.1 y 3.21.1, respectivamente. El lockfile fija una instalación reproducible; no asumir que rangos y resolución exacta coinciden siempre.
- `frontend/package.json`: `dev`, `build`, `preview`. `iniciar-windows.bat` facilita inicio; **iniciar MySQL** antes. `README.md` describe instalación y producción. `backend/scripts/check-database.js` es comprobación SQL de solo lectura; `backend/scripts/verify-integrations.js` consulta proveedores reales; `backend/scripts/verify-mail.js` puede **enviar** si se llama `mail:test`, por lo que no se ejecutó. `backend/test/*.test.js` incluye pruebas que escriben/crean bases temporales; no ejecutarlas sobre datos productivos. `playwright.config.js` inicia dos servidores y E2E puede crear registros.
- Git: rama local `main`, remoto llamado `origin` detectado (no se publica su URL ni se afirma estado en GitHub). Cambios anteriores del usuario presentes al iniciar esta tarea en `.gitignore`, `README.md`, `backend/.gitignore`, además de `backend/.env.example` sin seguimiento; **no fueron modificados** para este diagnóstico. `.gitignore` evita subir `.env`, dependencias, distribuciones, respaldos y certificados; `backend/.gitignore` permite expresamente `.env.example` si se decide añadirla más adelante. `frontend/.env.example` sí está versionado.
- Despliegue: no se hallaron archivos propios de Docker, docker-compose, CI de GitHub, configuración Vercel/Render ni especificación OpenAPI/Postman. Sí hay guía de Aiven/TLS en `README.md` y CA con `DB_SSL_CA_PATH` en `backend/src/database.js`. `npm run build` produce `frontend/dist` pero **no hay servidor estático de producción incluido que sirva la SPA**; backend sirve API, no assets. Se requiere diseñar hosting, fallback de rutas de BrowserRouter, HTTPS y `VITE_API_URL`/CORS correctos antes de despliegue.

## 9. Diagnóstico y riesgos priorizados

1. **Dependencia crítica del arranque SQL:** `database.js` conecta, crea/migra y hace seed al importarse; MySQL apagado impide iniciar cualquier endpoint, incluso `/api/health`. El mensaje puede acabar en `Detalle:` vacío si el error subyacente no trae `message` (incidente observado anteriormente). No ejecutar importaciones del módulo como prueba «inocua»: implican DDL. `DB_SKIP_CREATE` no resuelve una base apagada.
2. **Alcance académico desalineado:** el backend actual **ya incluye** MySQL, autenticación y CRUD, mientras la sesión 3 pide únicamente base Node/Express/CORS/dotenv/Nodemon/estructura modular/rutas de prueba. No desmantelar el proyecto actual para cumplir la práctica; planificar un esqueleto académico separado o una estrategia de aislamiento consensuada, sin implementarlo en esta fase de diagnóstico.
3. **Acoplamiento y migraciones:** `server.js` y `database.js` concentran responsabilidades; pasar a Prisma/Zod cambia consultas, esquema, migración, carga inicial, tests y contratos. Reconciliar `backend/database/ecoturismo.sql`, `backend/sql/phpmyadmin.sql` y migraciones con datos reales; `CREATE TABLE IF NOT EXISTS` no repara esquemas existentes. Hacer backup y plan reversible antes de migrar; no ejecutar Prisma `db push` sobre la BD actual sin plan de datos.
4. **Contratos de datos delicados:** mantener UUID de texto, IDs externos estables, `highlights_json`, `route_geometry_json`, nombres de columnas, `dateStrings`, decimales, `NULL` para tiempo aéreo, claves foráneas, restricciones, 8 semillas y separación de admin/JWT. Los filtros de país/ciudad no equivalen a entidades normalizadas; búsqueda mundial no equivale a catálogo verificado.
5. **Modularidad funcional incompleta:** favoritos, CRUD de lugares, experiencias y gastronomía como entidades, perfiles de usuario y vuelos reales no existen; panel solo gestiona usuarios activos y avisos. Mantener etiquetas DEMO, notas de referencia Unsplash y mensajes de indisponibilidad al adaptar UI.
6. **Robustez/producción:** caches, rate limits y sesiones admin son locales al proceso; token viajero en `localStorage`; CORS y JWT dependen de configuración; SMTP depende de proveedor externo y no hay cola persistente; Photon y teselas OSM tienen límites externos; la versión MySQL 8 de migraciones no fue certificada en esta revisión. `VERIFICACION.md` reporta históricamente alertas moderadas de Router, pero **no se ejecutó hoy `npm audit`**.
7. **Diferencia entre UI y modelo:** SQL admite duración/notas por parada y estado de viaje, pero el planificador actual no muestra edición de esos campos ni flujo explícito de estados. `RouteSketch.jsx` queda como componente alternativo sin uso actual. No borrar código existente antes de confirmar su propósito.
8. **Branding:** TRAVELIA exigirá revisar títulos, correos, logo/alt, URLs/metadatos, créditos, documentos y textos. Preservar paleta, assets/atribuciones, responsive y accesibilidad del frontend existente; no cambiar identificadores persistidos sin migración.

## 10. Preparación de TRAVELIA y límite de sesión 3

| Requisito futuro | Situación actual | Compatibilidad y adaptación futura (NO ejecutar ahora) |
|---|---|---|
| React + JavaScript | React JSX y JS en `frontend/src` | **Compatible**; preservar páginas/componentes, estilos, mapa y contratos. |
| Node.js + Express | `backend/src/server.js`, `admin.js` | **Compatible**; modularizar rutas, controladores, servicios y errores sin romper API. |
| MySQL | MariaDB/MySQL con `mysql2`, esquema SQL activo | **Compatible como motor**; conservar datos/esquema; adaptar acceso al ORM cuando corresponda. |
| Prisma ORM | Ausente | **Por implementar después de sesión 3**: mapear tablas reales/IDs/relaciones/DDL legado, migraciones seguras y seed. |
| Zod | Ausente | **Después**: sustituir validaciones manuales preservando límites y mensajes/contratos. |
| JWT | `jsonwebtoken` para viajero | **Compatible**; admin deliberadamente usa sesión opaca, no sustituirla sin requisitos claros. |
| bcryptjs | Instalado y usado | **Compatible**; conservar hashes existentes. |
| Swagger/OpenAPI | Ausente | **Después**: documentar endpoints existentes y sus protecciones/respuestas. |
| Postman | Sin colección en el árbol | **Después**: colección/entornos sin credenciales reales, derivados de OpenAPI si procede. |
| Jest + Supertest | No instalados; hay `node:test` y Playwright | **Después**: añadir/adaptar tests para API sin destruir los existentes; aislar BD de prueba. |
| Git + GitHub | Repositorio Git y remoto `origin`; proveedor del remoto no verificado | Git **presente**; verificar configuración/repositorio GitHub antes de afirmar publicación. |
| CORS y dotenv (sesión 3) | Ya presentes (`backend/src/server.js`, `database.js`) | **Compatibles** para plantilla mínima; no conectar SQL en rutas de prueba académicas. |
| Nodemon (sesión 3) | No instalado: se usa `node --watch` | Si es exigencia literal, incorporarlo **solo en una fase autorizada**; no confundir equivalencia funcional con cumplimiento formal. |
| Estructura modular y rutas de prueba (sesión 3) | Router admin modular; mayoría de rutas en `server.js`; `/api/health` existente pero arranque acoplado a SQL | **Parcial**; una ruta de prueba académica independiente de BD y una estructura modular serían trabajo de implementación futuro. |

**Secuencia sugerida sin ejecutar:** (1) acordar si la entrega de sesión 3 va en una carpeta/proyecto académico separado o en una rama diseñada para no interferir con la app actual; (2) documentar contratos y respaldo verificado; (3) construir solo el backend mínimo requerido para sesión 3 cuando sea autorizado; (4) en sesiones posteriores diseñar esquema Prisma + Zod y migración conservadora; (5) incorporar OpenAPI, Postman y Jest/Supertest, y migrar gradualmente frontend manteniendo pruebas y diseño. **No introducir todavía MySQL nuevo, Prisma, auth o CRUD en la entrega de sesión 3**; que ya existan en este repositorio no implica que haya que borrarlos.

## 11. Evidencia y límites de la revisión

- Evidencia directa: `package.json`, `frontend/package.json`, `backend/package.json`, `frontend/src/App.jsx`, `frontend/src/pages/*`, `frontend/src/components/*`, `frontend/src/context/*`, `frontend/src/data/*`, `backend/src/*`, `backend/database/*`, `backend/sql/phpmyadmin.sql`, `frontend/vite.config.js`, `playwright.config.js`, `scripts/dev.mjs`, `backend/scripts/*`, tests, documentación y `.gitignore` citados arriba. Archivos binarios y backups inventariados por nombre, no analizados internamente.
- Comprobaciones actuales: `npm run check` **aprobado**; `npm run db:check` **aprobado** para MariaDB 10.4.32 con tablas/FK previstas; `npm ls --depth=0 --workspaces` mostró las versiones instaladas anteriores. No se examinaron cuentas, contraseñas, tokens ni contenido de respaldos. No se hicieron escrituras SQL.
- **No verificado en esta revisión:** ejecución HTTP de todas las rutas, build, suite de pruebas, E2E, navegadores/red, respuesta en vivo de Photon/ORS/OpenWeather/Unsplash, SMTP real, MySQL 8, despliegue en producción y GitHub remoto. Resultados previos de `VERIFICACION.md` y `ADMINISTRACION.md` son evidencia histórica, no una nueva certificación.

**Regla para el siguiente asistente:** conservar el proyecto original y su diseño; confirmar con el usuario el aislamiento de la sesión 3 antes de programar; nunca sustituir la BD existente ni borrar backups/código legado basándose solo en este documento.
