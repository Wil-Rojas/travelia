# TRAVELIA — Plataforma turística (versión local)

> **ESTADO ACTUAL: 92/92 Node, 18/18 Playwright.** Contacto GeoNames/Wikimedia configurado solo en `backend/.env`. En `/explorar` y, bajo consulta voluntaria, en `/destinos/c-1`, Cusco enlaza GeoNames 3941584 ↔ Wikidata Q5582862 (P1566), muestra resumen Wikipedia en español y foto Commons con autor y CC BY-SA 3.0; en su ficha, Overpass alternativo VK Maps entregó 44 POI acotados con ODbL. [Evidencias auténticas](evidencias/sesion05/INDICE_CAPTURAS.md). Private.coffee tiene fallo de servidor; ninguna de estas pruebas demuestra cobertura global ni disponibilidad garantizada. **Los estados de “sin contacto” y “sin Wikipedia” en las notas históricas siguientes están superados.**

> **Etapa B, Wikimedia/OSM (10/12/2026):** la ficha de destino contiene un módulo de atractivos Overpass y consulta editorial por Q Wikidata, con comprobaciones de país/coordenadas, licencia individual Commons y atribuciones. **No está operativo en red todavía:** falta un contacto auténtico en `TRAVELIA_API_CONTACT_EMAIL` de `backend/.env` y prueba con respuestas reales; mientras tanto muestra indisponibilidad y no transmite solicitudes. Para verificar sin revelar el contacto: `npm run verify:tourism -w backend`. No escribe OSM/Wikimedia en `travelia_bd`. [Registro de API](CUENTAS_API_TRAVELIA.md) · [matriz](MATRIZ_APROVECHAMIENTO_APIS.md).

> **Catálogo internacional (10/12/2026):** en `/explorar` al elegir país se muestran ficha y ciudades consultadas a countries.dev / GeoNames (CC BY 4.0), y la ficha de destino incluye información del país cuando tiene ISO. El centro administrativo presenta solicitudes y errores **solo del proceso actual**. No se sincroniza este proveedor ni se persisten automáticamente ciudades o cifras; se muestran créditos y fecha de consulta. [Matriz](MATRIZ_APROVECHAMIENTO_APIS.md). No se han verificado imágenes ni textos Wikipedia por identidad de destino.

> **Continuación 9/12/2026:** conversor de monedas Frankfurter v2 disponible en `/monedas` y `/planificar`; `/api/currency/currencies` y `/api/currency/convert` utilizan tasas de referencia fechadas, incluyendo PEN y consulta histórica, no cotizaciones bancarias. OpenRouteService usa la nueva URL HeiGIT y se verificaron tres perfiles reales con clave local sin exponerla; sin respuesta válida continúa mostrando indisponibilidad. Estudio de seguridad: 7 avisos `npm audit` pendientes; [matriz de riesgos](AUDITORIA_INTEGRAL_TRAVELIA.md). [Registro de APIs](CUENTAS_API_TRAVELIA.md) · [plan](PLAN_FINALIZACION_TRAVELIA.md) · [aprovechamiento](MATRIZ_APROVECHAMIENTO_APIS.md). Pruebas de escritura solamente en temporales, nunca sobre `travelia_bd`.

> **Postman Desktop Sesión 05:** importar `TRAVELIA_SESION_05.postman_collection.json` y `TRAVELIA_SESION_05.postman_environment.json`; seguir el [procedimiento temporal](SESION_05_INFORME_ACTUAL.md#postman-desktop-pendiente-de-capturas). No usar el administrador permanente ni exportar entornos con valores actuales de contraseñas/tokens. Los recuentos de 12 ciudades y estados de XAMPP detenido en párrafos fechados 6/12 son **históricos**, no la instalación actual.

> **Acceso administrativo corregido:** se comprobó en `travelia_bd` que `admin@travelia.com` es el **único** administrador (`ADMINISTRADOR`) y está activo. Al iniciar sesión en `/acceso` entra automáticamente al panel `/admin`. La sesión administrativa sigue siendo opaca, separada del JWT público y validada de nuevo por el backend; el administrador puede visitar la portada y volver desde «Panel administrativo». Un viajero no obtiene acceso administrativo por conocer la URL. Al recargar el navegador o vencer la sesión administrativa puede ser necesario identificarse de nuevo en `/admin/login`. No se publican contraseñas ni tokens. Los párrafos históricos posteriores que indican «administrador permanente pendiente» describen el estado anterior a su creación personal.

> **Estado vigente de integración (6/12/2026):** `travelia_bd` conserva Prisma 7.10.1 y ahora tiene **tres migraciones**, **249 países sincronizados** desde FIRST.org, **12 ciudades** (incluida Berlín verificada por OpenWeather Geocoding) y **una lectura real de clima** guardada; esos conteos se comprobaron en el respaldo verificado posterior. El panel incorpora catálogo, visibilidad y sincronización protegidos, probado con administrador **solo temporal**. Experiencias, gastronomía y descripciones turísticas externas **no están resueltas**. La extensa cronología y cifras de ocho países/dos migraciones que siguen describen estados **históricos**, no instrucciones para restaurar ni importar bases antiguas. [Proveedores, límites y licencias](INTEGRACIONES_API_TRAVELIA.md) · [Informe vigente y restricciones](SESION_05_INFORME_ACTUAL.md).

> **Consolidación posterior, sin proveedores nuevos:** Explorar conecta los siete filtros regionales y sus países a `/api/countries`, y la consulta de ciudades por país a `/api/cities?country=PE&search=...`: aparecen ciudades guardadas y sugerencias verificadas de los geocodificadores, no un directorio completo de todas las ciudades del mundo. Para buscar una ciudad no guardada, selecciona el país, escribe el nombre y pulsa su sugerencia; las fichas, fotos curadas y el clima muestran indisponibilidad cuando no haya datos verificados. El panel `/admin` permite buscar, filtrar por visibilidad, región o país, paginar y ocultar/mostrar registros, sincronizar países y ciudades y consultar recuentos reales. El administrador permanente debe crear su contraseña personalmente; las capturas de panel **49 y 51** se obtuvieron exclusivamente en una base temporal. La figura **50** muestra la exploración sobre `travelia_bd` en modo lectura. Véanse [resultados vigentes](SESION_05_INFORME_ACTUAL.md) y [capturas](evidencias/sesion05/INDICE_CAPTURAS.md). Las instrucciones operativas históricas más abajo sobre `ecoturismo_db` **no corresponden** a esta instalación.

> **Actualización de la recuperación (6/12/2026): intervención detenida.** Se conservaron y duplicaron los respaldos en `C:\Users\USER\Documents\TRAVELIA_MariaDB_Recovery_20261206` y se tomó una nueva copia física del estado actual; se verificaron por SHA-256 archivo por archivo. En ensayos exclusivos sobre copias, `aria_chk --recover` y `--safe-recover` dejaron **0 de las 3 filas** de `mysql.db` en la copia más reciente; un respaldo histórico del 5/12 recuperó tres, pero **no puede garantizarse que sean los permisos originales actuales**. Por la condición de seguridad solicitada, **no se modificó `mysql.db` activo ni se volvió a arrancar MariaDB**. El servidor permanece detenido; las bases no se pueden comprobar por SQL ni completar las suites y respaldos SQL nuevos. [Comandos, resultados y siguientes decisiones](SESION_05_RESULTADOS.md).

> **Contexto anterior a los ensayos:** se respaldaron y cotejaron por SHA-256 los 235 archivos de `C:\xampp\mysql\data`, se movieron a cuarentena los dos registros de control/log Aria afectados y el único arranque posterior superó Aria, pero se detuvo por corrupción de `mysql.db`. No se tocaron archivos InnoDB ni carpetas de bases; **no es posible certificar mediante SELECT el estado actual** de `travelia_bd` o `ecoturismo_db`, ni generar aún respaldos SQL nuevos. Antes del fallo, `travelia_bd` tenía dos migraciones, seed, 13 tablas de dominio y 15 FK verificados; HTTP/Playwright pasaron y se guardaron capturas reales phpMyAdmin 41–43. `ecoturismo_db` no se eliminó y cuenta con respaldo SQL previo. Administrador permanente y Postman Desktop pendientes. [Diagnóstico, respaldos y pruebas](SESION_05_RESULTADOS.md) · [Reanudación](backend/prisma/reconstruction/PROCEDIMIENTO_TRAVELIA_BD.md) · [Capturas](evidencias/sesion05/INDICE_CAPTURAS.md). El plan de DROP de la base antigua está cancelado.

> **Sesión 05, etapa previa al corte (5/12/2026):** Prisma 7.10.1 creó en **temporales** diez tablas principales en español, tres auxiliares y 15 FK. Playwright probó navegación, búsqueda de Berlín fuera del seed, registro, itinerarios y administración; Node/Fetch probó recuperación por SMTP local y persistencia tras reiniciar. Un respaldo privado actualizado de `ecoturismo_db` fue restaurado y el **SQL exacto de corte y reversión se ensayó en temporal**, incluyendo cinco vistas heredadas que colisionaban con Prisma. **Nada se eliminó ni migró en `ecoturismo_db`**, y el backend normal aún utiliza el esquema anterior. El nuevo backend y seed siguen bloqueados para la definitiva hasta autorización expresa. [Procedimiento y SQL propuestos](backend/prisma/reconstruction/PROCEDIMIENTO.md) · [Resultados y límites](SESION_05_RESULTADOS.md) · [32 capturas temporales intactas](evidencias/sesion05/INDICE_CAPTURAS.md). Las instrucciones históricas siguientes corresponden al backend heredado.

### Verificaciones seguras de sesión 05

```powershell
npm run db:check
npm run db:inspect:session05 -w backend   # Solo metadatos y conteos, sin datos personales
cd backend
npx prisma validate
npx prisma generate                       # Regenerar cliente JS ignorado por Git
node scripts/verify-session05-temporary.mjs # Crea y elimina solo travelia_test_*, NO la base real
```

Para realizar un respaldo privado recuperable fuera del repositorio, desde `backend/`: `node scripts/backup-verify-session05.mjs`; requiere XAMPP y permisos para crear/eliminar una base **temporal** de restauración. Guarde `ecoturismo_db.sql` y `verificacion.json` exclusivamente en la carpeta privada indicada en la salida del comando. No publique el SQL, el `.env` ni fotografías de la información de usuarios. Para generar las visualizaciones honestamente etiquetadas (archivos/logs reales, **no interfaces simuladas**), desde la raíz: `node scripts/session05-diagram.mjs` y `node scripts/session05-evidence.mjs`. El modo de prueba Prisma `TRAVELIA_SESSION05=true` requiere simultáneamente `TRAVELIA_HTTP_ONLY=true`, una base `travelia_test_*` y escucha solo en 127.0.0.1; el inicio normal jamás monta esas rutas.

**El mundo está por descubrir.** Explora nuevos destinos, descubre experiencias y diseña tu próxima aventura. Proyecto integrador de Plataformas para el Desarrollo de Aplicaciones, Universidad Andina del Cusco. Esta aplicación reutiliza EcoTurismo Inteligente: React, CSS, Node.js, Express y MySQL/MariaDB. El contenido editorial inicial se centra en Perú/Cusco; la búsqueda mundial existente permite explorar otros países. Consulta `DIAGNOSTICO_TRAVELIA.md` para el inventario anterior a la transformación.

> **APIs externas con respaldo seguro.** OpenRouteService, OpenWeather y Unsplash se consultan exclusivamente desde Express cuando sus claves están en `backend/.env`. Si falta una clave, conexión, resultados o cuota, la aplicación conserva el catálogo local y rotula los respaldos DEMO; nunca los presenta como resultados reales.

## 1. Instalación en Windows (Visual Studio Code)

Requisitos: **Node.js versión 22.13 o superior** (preferiblemente Node 22 LTS), npm, **XAMPP** con MySQL/MariaDB y un navegador web.

1. Extrae `EcoTurismo_Inteligente_Web.zip`.
2. Abre **XAMPP Control Panel** y pulsa **Start** en **MySQL** (y en **Apache** si quieres abrir phpMyAdmin).
3. Abre la carpeta `EcoTurismo_Inteligente_Web` en Visual Studio Code: **Archivo → Abrir carpeta**.
4. Abre la terminal integrada: **Terminal → Nuevo terminal**.
5. Ejecuta:

   ```powershell
   npm install
   npm run dev
   ```

6. Ingresa a **http://localhost:5173**.
7. El backend responde en **http://localhost:4000/api/health**.
8. La base de datos se crea y actualiza sola. Ábrela en **http://localhost/phpmyadmin** → base **`ecoturismo_db`**.

**Alternativa Windows:** también puedes hacer doble clic en `iniciar-windows.bat` (instala dependencias la primera vez).

> Mantén la terminal abierta mientras utilizas el sistema. Para detenerlo, pulsa **Ctrl+C**.

## 2. ¿Qué funciona ahora?

| Área | Funcionalidades actuales |
|---|---|
| Inicio | Hero, buscador, destinos destacados, acceso al planificador |
| Explorar | Buscar destinos, filtrar por categoría, abrir fichas |
| Destinos | Descripción, región, duración, lugares destacados, botón «Añadir a mi itinerario» |
| Planificador | Nombre, fechas, hasta 10 paradas con buscador de ciudades, reordenación, fecha de visita, transporte, vista esquemática |
| Rutas | OpenRouteService para distancia, duración y trazado cuando está disponible; cálculo geométrico **DEMO** explícito como respaldo |
| Clima | Condiciones actuales y pronóstico gratuito de OpenWeather, sin datos inventados si no está disponible |
| Fotografías | Archivos locales con autoría y origen asociados a identidades concretas del catálogo; consulta de foto Wikidata/Commons verificada bajo demanda en fichas compatibles. Unsplash por palabra clave **no** acredita identidad del lugar y no se usa automáticamente en tarjetas; si falta verificación se muestra una ilustración, no una foto ficticia. |
| Gastronomía | `/gastronomia`: selección de país visible y consulta voluntaria de una muestra de preparaciones/bebidas de Wikidata, búsqueda dentro de la muestra y detalle bajo demanda. No equivale a una guía de recetas o alérgenos; faltan persistencia, verificación de categorías y cobertura internacional completa. |
| Usuarios | Registro, inicio/cierre de sesión, contraseñas hasheadas, JWT |
| Recuperación | Correo SMTP, enlace de 30 minutos y un solo uso; invalida las sesiones anteriores al cambiar la contraseña |
| Búsqueda mundial | Países, ciudades y lugares turísticos mediante Photon/OpenStreetMap y OpenWeather; filtros de país, ciudad/región disponible y categoría |
| Avión | Conexiones ilustrativas en el mapa y distancia geodésica; sin vuelos, aeropuertos, precios, horarios o tiempos inventados |
| Mis viajes | Guardar, listar, editar, duplicar, eliminar itinerarios del usuario |
| Base de datos | Tablas reales MySQL/MariaDB: usuarios, destinos, viajes, paradas, tramos; semilla de 8 destinos y ciudades externas guardadas al añadirlas |
| Diseño | Responsive para computadora, tablet y teléfono |

Las respuestas externas se guardan temporalmente en memoria para evitar consultas repetidas. La vista de ruta sigue siendo ilustrativa: cuando OpenRouteService devuelve geometría, dibuja ese recorrido, pero no reemplaza el mapa por un proveedor cartográfico.

## 3. Tecnologías

- **Frontend:** React 18 + Vite 6 + React Router + CSS.
- **Backend:** Node.js 22 + Express 4, REST API.
- **Base de datos local:** MySQL/MariaDB de XAMPP, cliente `mysql2` y administración con **phpMyAdmin**.
- **Seguridad:** bcryptjs para contraseñas y JWT para rutas privadas.

La base `ecoturismo_db` se crea automáticamente al iniciar el backend y queda disponible en phpMyAdmin. La ruta calculada al guardar un viaje —real si OpenRouteService está disponible o DEMO identificada— queda asociada al itinerario y sus tramos. En avión se conserva la distancia geométrica y la duración permanece `NULL`.

Las migraciones de `backend/src/migrations.js` son reentrantes y se registran en `schema_migrations`. Añaden metadatos de lugares, `users.auth_version`, roles/estado, avisos, `password_reset_tokens` y compatibilidad del transporte con `flight`, sin borrar usuarios, destinos o viajes. El antiguo `password_resets`, si existe, queda conservado como legado; sus enlaces se copian sin sobrescribir tokens existentes. Probadas mediante reejecuciones en bases aisladas de MariaDB; **la base existente se diagnosticó exclusivamente con SELECT** durante esta verificación. La rama específica de MySQL 8 necesita comprobarse en una instancia de esa versión antes de desplegar allí.

## 4. Estructura de carpetas

```text
EcoTurismo_Inteligente_Web/
├── frontend/
│   ├── public/images/          # Fotos locales verificadas y marcador neutro
│   ├── public/fonts/           # Montserrat y Bree Serif (SIL OFL 1.1)
│   ├── src/
│   │   ├── App.jsx              # Navegación general
│   │   ├── styles.css           # Base responsive y tipografía
│   │   ├── travelia.css         # Identidad editorial verde
│   │   ├── api.js               # Cliente REST propio
│   │   ├── context/AuthContext.jsx
│   │   ├── components/          # Tarjetas, avisos y mapa esquemático
│   │   └── pages/               # Inicio, Explorar, Destino, Planificador,
│   │                             Mis viajes, Inicio de sesión
│   └── vite.config.js           # Proxy a Express (localhost:4000)
├── backend/
│   ├── src/server.js            # Arranque HTTP, modos de verificación
│   ├── src/business.js          # Endpoints de negocio heredados
│   ├── src/database.js          # Conexión MySQL, esquema, consultas y catálogo demo
│   ├── src/integrations.js      # Clientes de las tres API y caché temporal
│   └── database/ecoturismo.sql  # Esquema y datos para importar en phpMyAdmin
├── scripts/dev.mjs
├── iniciar-windows.bat
└── package.json
```

## 5. Endpoints propios de Express

| Método | Ruta | Función |
|---|---|---|
| GET | `/api/health` | Estado de servidor |
| GET | `/api/integrations/status` | Estado de configuración de las API, sin exponer claves |
| GET | `/api/countries` | Países/territorios ISO para el filtro mundial |
| GET | `/api/destinations` | Lista y filtros `search`, `category`, `country`, `city` |
| GET | `/api/destinations/:id` | Detalle de un destino |
| GET | `/api/places` | Sugerencias de MySQL, Photon/OSM y OpenWeather, sin persistirlas |
| POST | `/api/destinations/ensure` | Guarda una sugerencia externa firmada (`proof`) con coordenadas reales e ID estable |
| POST | `/api/auth/register` | Registrar cuenta |
| POST | `/api/auth/login` | Iniciar sesión |
| GET | `/api/auth/me` | Información del usuario autenticado |
| POST | `/api/admin/login` | Acceso con correo/contraseña; sesión opaca en memoria, 15 minutos máximos sin actividad |
| POST | `/api/admin/logout`, `/api/admin/activity` | Revocar la sesión o comunicar actividad real |
| GET | `/api/admin/me`, `/api/admin/stats` | Perfil administrativo y totales reales |
| GET | `/api/admin/users` | Usuarios sin hashes, búsqueda y paginación |
| PATCH | `/api/admin/users/:id/active` | Activar/desactivar; no cambia roles ni borra cuentas |
| GET/POST | `/api/admin/notices` | Listar/crear avisos |
| PUT | `/api/admin/notices/:id` | Editar, publicar o retirar un aviso |
| GET | `/api/notices` | Avisos publicados del sitio público |
| POST | `/api/auth/forgot-password` | Solicitar correo (`email`); respuesta genérica para proteger la existencia de cuentas |
| POST | `/api/auth/reset-password` | Cambiar contraseña (`token`, `password`); enlace válido una vez durante 30 minutos |
| GET | `/api/trips` | Itinerarios guardados, requiere Bearer Token |
| POST | `/api/trips` | Crear itinerario, requiere Bearer Token |
| GET | `/api/trips/:id` | Ver itinerario propio |
| PUT | `/api/trips/:id` | Modificar itinerario propio |
| POST | `/api/trips/:id/duplicate` | Duplicar itinerario propio |
| DELETE | `/api/trips/:id` | Eliminar itinerario propio |
| POST | `/api/routes` | Ruta OpenRouteService o respaldo DEMO explícito |
| GET | `/api/weather` | Clima actual y pronóstico gratuito de OpenWeather |
| GET | `/api/photos` | Búsqueda de imágenes y atribuciones de Unsplash |
| POST | `/api/photos/:id/download` | Seguimiento de descarga de Unsplash cuando corresponda |

Las rutas externas validan entradas, usan caché temporal acotada y no envían claves al navegador. Manejan tiempos de espera, respuestas incompletas y cuota 429 (con pausa temporal por proveedor). Los formularios sensibles tienen límites por IP. Son límites en memoria para una instancia; en producción con varios procesos se necesita un almacén compartido.

## 6. Probar una historia completa

1. En `http://localhost:5173`, entra a **Explorar** y busca «Cusco».
2. Abre una ficha y pulsa **Añadir a mi itinerario**.
3. En el **Planificador**, busca otra ciudad (por ejemplo, «Madrid»), selecciona una sugerencia y añádela como parada. El texto libre no se guarda como destino.
4. Elige fechas y transporte, y pulsa **Calcular recorrido** para ver la ruta real o el respaldo **DEMO** claramente rotulado.
5. Pulsa **Guardar itinerario**: si no tienes cuenta, el sitio te llevará a crearla y conservará el borrador.
6. Una vez autenticado, guarda el viaje, ve a **Mis viajes** y pruébalo: **Editar**, **Duplicar**, **Eliminar**.

## 7. Preparar variables de entorno

En desarrollo puedes ejecutar sin configurar `.env`. Para configurar tu propio secreto JWT:

- Copia `backend/.env.example` como `backend/.env`.
- Cambia `JWT_SECRET` por un valor largo, único y secreto.
- Agrega `OPENROUTESERVICE_API_KEY`, `OPENWEATHER_API_KEY` y `UNSPLASH_ACCESS_KEY` con sus valores reales.
- `PORT=4000` y `CLIENT_URL=http://localhost:5173` son los valores por defecto.
- La conexión a MySQL usa por defecto `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_USER=root`, `DB_PASSWORD=` (vacío) y `DB_NAME=ecoturismo_db`, que son los valores habituales de XAMPP. Si tu instalación tiene contraseña, escríbela en `DB_PASSWORD`.

### MySQL en Aiven (producción)

Conserva `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME=ecoturismo_db` con los valores privados del servicio. Añade `DB_SKIP_CREATE=true` para no intentar crear la base existente y `DB_SSL_CA_PATH` con la ruta al certificado CA descargado de Aiven, montado fuera del repositorio (preferiblemente una ruta absoluta). Las rutas relativas se resuelven desde el directorio de ejecución; los scripts npm del backend se ejecutan desde `backend/`.

El backend lee el CA con Node.js y verifica tanto la cadena del certificado como el nombre del servidor: usa el hostname de Aiven, no una IP alternativa. Si no puede leer el CA o conectar a la base, detiene el arranque antes de inicializar tablas. No desactives la verificación TLS. En XAMPP deja `DB_SSL_CA_PATH` vacío y `DB_SKIP_CREATE=false` para conservar la creación automática local.

Las migraciones usan DDL compatible con MySQL 8.4 y MariaDB: añaden tablas/columnas si faltan, amplían el `CHECK` de transporte y copian tokens antiguos sin reemplazar filas existentes. No eliminan tablas ni datos; solo crean y retiran una rutina auxiliar. El usuario de migración necesita permisos de DDL, índices, claves foráneas y `CREATE ROUTINE`, `ALTER ROUTINE`, `EXECUTE`, además de lectura/escritura. Un esquema previo incompatible provoca un error en lugar de convertir sus datos a ciegas. Haz un respaldo antes del primer despliegue: MySQL confirma DDL de forma implícita y una migración fallida puede quedar parcialmente aplicada, aunque es reentrante. `DB_SKIP_CREATE` omite únicamente la creación de la base, no las migraciones.

No publiques `.env`, contraseñas ni certificados. Ejecuta pruebas que escriben datos únicamente sobre una base de pruebas; las pruebas de migración existentes crean bases temporales y requieren permisos de creación/eliminación, por lo que no deben ejecutarse con el usuario restringido de producción.

### Importar la base en phpMyAdmin

El backend crea las tablas y los 8 destinos automáticamente, así que no es obligatorio importar nada. Si prefieres hacerlo manualmente:

1. Inicia **MySQL** y **Apache** en XAMPP.
2. Entra a **http://localhost/phpmyadmin**.
3. Pestaña **Importar** → selecciona `backend/database/ecoturismo.sql` → **Continuar**.
4. Verás la base `ecoturismo_db` con las tablas `users`, `destinations`, `trips`, `trip_stops` y `trip_segments`.

**No publiques** el archivo `.env` ni claves reales. El frontend nunca debe contener estas variables.

### Recuperación de contraseña (SMTP)

Para Gmail configura exclusivamente en `backend/.env`:

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
CLIENT_URL=http://localhost:5173
SMTP_TEST_TO=
```

Completa `SMTP_USER` con tu correo y `SMTP_PASS` con una **contraseña de aplicación de Google**, no la contraseña normal. Activa la verificación en dos pasos y crea la contraseña en <https://myaccount.google.com/apppasswords> (la disponibilidad depende de las políticas de la cuenta). No compartas el `.env`. `SMTP_FROM` es opcional: sin él se usa `SMTP_USER`; para un alias debe estar autorizado en Gmail. `SMTP_PASSWORD` sigue admitido como alias antiguo, pero `SMTP_PASS` tiene prioridad. No dupliques variables al editar `.env`.

El backend usa Gmail/465/TLS por defecto y no permite degradar TLS al usar `smtp.gmail.com`. Otros servidores SMTP siguen disponibles para pruebas o proveedores distintos. Reinicia Express después de configurar `.env`. En producción usa HTTPS en `CLIENT_URL`; el enlace nunca se construye desde cabeceras enviadas por el usuario.

`npm run mail:verify` comprueba conexión/autenticación SMTP. Con un destinatario autorizado en `SMTP_TEST_TO`, `npm run mail:test` envía un correo real de comprobación sin tokens ni contraseñas. Que SMTP lo acepte no prueba recepción: verifica la bandeja y spam. Si faltan credenciales, ambos comandos terminan con estado pendiente y **no envían** nada.

Sin SMTP, el formulario informa que el correo no está configurado (503); no muestra enlaces ni simula entregas. Una respuesta genérica 202 no certifica recepción: si SMTP falla, se invalida el token y se registra un aviso sin credenciales. Configura y prueba una entrega real, carpeta de spam, SPF/DKIM/DMARC y la seguridad TLS antes de publicar.

El token tiene 256 bits aleatorios; solo su SHA-256 y vencimiento se guardan en MySQL. Un nuevo enlace sustituye al anterior. El cambio de contraseña consume el token transaccionalmente y revoca los JWT anteriores. El enlace lleva el token en el fragmento `#token=…`, no en una consulta que llegue a los registros HTTP; se envía al backend únicamente al confirmar el formulario. No compartas ese enlace.

**Seguridad del ejemplo:** se retiraron claves del antiguo `.env.example`. Si alguna era real o fue compartida, revócala y reemplázala en el proveedor. No se alteraron las claves privadas de APIs ni los respaldos existentes. En la revisión de Gmail solo se añadieron los campos SMTP sin credenciales a `backend/.env`.

### Cobertura mundial

Photon (`https://photon.komoot.io`) aporta datos reales de OpenStreetMap sin clave. OpenWeather mejora las ciudades y sus nombres en español. Se traducen únicamente términos genéricos de búsqueda (por ejemplo, «torre» → «tower»), nunca datos geográficos. Las fichas conservan país, región, coordenadas y proveedor; las categorías se derivan de los tipos OSM disponibles. Las fotos de Unsplash se rotulan como referencias, no como prueba de que representan exactamente el lugar.

La cobertura y relevancia dependen del proveedor. Filtrar un país muestra los lugares disponibles/guardados y las coincidencias geocodificadas, no un catálogo turístico exhaustivo. El filtro de ciudad/región usa los datos realmente disponibles. El servicio público Photon no tiene garantía de disponibilidad; para tráfico de producción considera una instancia propia o un proveedor con acuerdo de servicio.

## 8. Pruebas

Con **MySQL encendido en XAMPP**:

```powershell
npm run db:check
npm run check
npm run build
npx playwright install chromium
npx playwright test --config playwright.readonly.config.js
node scripts/verify-session03.mjs
```

`npm run db:check` consulta la base existente solo con SELECT: siete tablas InnoDB, claves foráneas y compatibilidad de tipos/collations, sin imprimir registros. Playwright de lectura inicia backend 4006 y Vite 5176. **No ejecutar `npm test` ni `npm run test:e2e` directamente contra la base real:** ahora están bloqueados sin base aislada. `node scripts/verify-session03.mjs` crea una base local nueva `travelia_s03_*` para las escrituras, con JWT efímero y SMTP local en 127.0.0.1:4026 (sin correos externos); comprueba Nodemon y 13 GET académicos, ejecuta backend, Playwright funcional y capturas, y retira **solo** la base que creó. Requiere permisos locales CREATE/DROP DATABASE; las pruebas de migración crean y eliminan además sus propias bases temporales. Las búsquedas mundiales consultan proveedores reales y requieren Internet; los errores de red simulados son solo pruebas de manejo de fallos. Resultados de esta ejecución y capturas en `SESION_03_RESULTADOS.md` y `evidencias/sesion03/`.

`npm run verify:integrations` realiza peticiones reales pequeñas a las tres APIs y al geocodificador, sin imprimir claves; **no se ejecutó en esta verificación**. «Configurado» en `/api/integrations/status` solo indica presencia de una variable, no garantiza que la credencial sea válida. Consulta [VERIFICACION.md](VERIFICACION.md) para verificaciones anteriores y [SESION_03_RESULTADOS.md](SESION_03_RESULTADOS.md) para esta sesión.

## 9. Consideraciones para publicar

Es una **versión académica local**. Antes de desplegarla en Internet: configurar JWT seguro, HTTPS, SMTP, límites distribuidos y proxy de confianza según el despliegue, un usuario MySQL con contraseña (no `root` sin contraseña), copias de seguridad y revisar licencias/atribuciones. No fijes `trust proxy` sin conocer la infraestructura. Para MySQL remoto con TLS consulta la configuración de Aiven anterior.

## 10. Verificar las integraciones

1. En una ficha de destino, confirma que el clima indique OpenWeather y que la galería muestre el crédito al fotógrafo y a Unsplash.
2. En el planificador, añade dos paradas y pulsa **Calcular recorrido**. El panel mostrará «DISTANCIA REAL» solo si OpenRouteService respondió; de otro modo dirá «DEMO».
3. Sin claves o conexión, los mismos espacios deben mostrar mensajes de indisponibilidad o DEMO, sin datos meteorológicos inventados.
4. En avión confirma la línea discontinua y el icono de avión. El tiempo debe ser «No disponible»: los puntos son destinos, no aeropuertos ni vuelos confirmados.

## 11. Administración y esquema existente

En el footer, **Tu cuenta → Admin** abre `/admin/login`, con layout exclusivo sin navbar ni footer públicos. Usa las credenciales de una cuenta existente con `role='admin'` e `is_active=1`; no se crean administradores ni contraseñas predeterminadas. El registro público siempre crea usuarios normales. Cada endpoint del panel vuelve a consultar permisos/estado en MySQL; no acepta un rol enviado por el navegador. El administrador no puede desactivar su propia cuenta y la desactivación revoca sesiones y enlaces de recuperación sin borrar sus viajes.

La sesión administrativa está **solo en memoria**, separada del JWT del viajero. Se exige login de nuevo al recargar/F5, abrir otra pestaña o volver después de salir del área administrativa. Logout e inactividad de 15 minutos invalidan el token en Express; las consultas sin interacción no mantienen el navegador conectado. No hay token administrativo en cookies, `localStorage` o `sessionStorage`. Consulta los límites de cierre abrupto y despliegue en [ADMINISTRACION.md](ADMINISTRACION.md).

El panel no configura ni consulta las tres APIs externas. Los avisos se publican como texto, sin HTML ejecutable. Consulta [ADMINISTRACION.md](ADMINISTRACION.md) para archivos afectados, diagnóstico, migración importable en phpMyAdmin y límites de verificación.

## 12. TRAVELIA: sesión 3 y arquitectura vigente

La identidad pública usa una cabecera de dos niveles, hero fotográfico con carrusel React, búsqueda, destinos reales, experiencias editoriales vinculadas a filtros disponibles y un diseño verde claro compartido entre páginas. La referencia de composición fue `REFERENCIA_VISUAL.txt` y <https://www.peru.travel/es>; no se incluyen assets, contenido ni scripts de terceros de ese portal. Las fichas, viajes, autenticación, avisos y conexiones con Photon, OpenWeather, OpenRouteService, Unsplash y OpenStreetMap mantienen sus contratos previos.

**Requisitos:** Node.js 22.13+, npm, MySQL/MariaDB (XAMPP local). `node -v`, `npm -v`, `npm install`. Inicializa MySQL desde XAMPP antes de arrancar la API completa; Apache solo es necesario para phpMyAdmin. Ejecuta `npm run dev` en la raíz (Nodemon para el workspace backend, Vite para frontend), o `npm run dev -w backend` y `npm run dev -w frontend` en dos terminales. La API permanece en el puerto 4000 y Vite en el 5173. `npm run start -w backend` utiliza Node sin monitor. No se reinicializó npm ni se creó otro proyecto.

**Estructura incremental:** `backend/src/app.js` configura HTTP/CORS/JSON/errores sin importar MySQL; `backend/src/routes/index.js` registra `/`, `/api/health`, trece routers de diagnóstico y el montaje funcional. Cada carpeta de `backend/src/modules/{auth,users,countries,cities,categories,attractions,experiences,dishes,weather,trips,itineraries,favorites,admin}` tiene archivos `.routes.js`, `.controller.js` y `.service.js` para la ruta de diagnóstico (no CRUD). `backend/src/modules/diagnostics/diagnostics.service.js` comparte solo el formato de respuesta; países, clima y administración tienen además registro funcional separado. Las demás rutas de negocio siguen en `backend/src/business.js` (extraídas de `server.js`) y se reorganizarán gradualmente sin cambiar contratos. `backend/src/server.js` decide el modo y arranca el servidor. La inicialización DDL del modo normal aún reside en `backend/src/database.js`; **solo el modo `TRAVELIA_HTTP_ONLY=true` evita importar la BD**. `TRAVELIA_READ_ONLY=true` conecta y valida con `SELECT 1`, pero omite creación, migración y semilla; bloquea escrituras HTTP, y la búsqueda de destinos consulta únicamente el catálogo local. No usar el modo de lectura como sustituto de un usuario SQL con permisos SELECT en producción.

**Rutas académicas de desarrollo:** `GET /` → `{ "success": true, "message": "API REST de TRAVELIA funcionando correctamente" }`; `GET /api/health` conserva su formato (`ok`, `name`, `database`, `integrations`). `GET /api/test/{auth|users|countries|cities|categories|attractions|experiences|dishes|weather|trips|itineraries|favorites|admin}` devuelve `{success:true,module,message,mode:'test'}` con HTTP 200. No consultan la BD ni representan CRUD. Rutas desconocidas bajo `/api` responden 404 JSON. En producción `/api/test/*` no se monta. Los endpoints funcionales continúan en el apartado 5; `/api/notices` y `/api/admin/*` permanecen operativos. El test aislado `node --test test/diagnostics.test.js` desde `backend/` monta `createApp()` sin conectarse a MySQL.

**Entorno:** copia la plantilla `backend/.env.example` a un archivo privado `backend/.env` cuando necesites configurar `PORT`, `CLIENT_URL`, `NODE_ENV`, `JWT_SECRET`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SKIP_CREATE`, `DB_SSL_CA_PATH`, `OPENROUTESERVICE_API_KEY`, `OPENWEATHER_API_KEY`, `UNSPLASH_ACCESS_KEY` y variables `SMTP_*`; para frontends en otros dominios usa `VITE_API_URL` en un `.env` privado de `frontend/`. No pongas claves de terceros en Vite ni sobrescribas los `.env` existentes. `TRAVELIA_HTTP_ONLY` y `TRAVELIA_READ_ONLY` son **flags temporales de verificación**: no son configuraciones de la app completa. En PowerShell, solo para comprobar Nodemon sin BD: `$env:TRAVELIA_HTTP_ONLY='true'; npm run dev -w backend` (en esa terminal; eliminar la variable antes del arranque normal con `Remove-Item Env:TRAVELIA_HTTP_ONLY`). Puedes importar `TRAVELIA_SESION_03.postman_collection.json` en Postman; solo tiene GET sin credenciales. Pruebas sin escrituras: `npm run check`, `npm run build`, `npm run db:check` (lectura SQL), `node --test test/diagnostics.test.js test/databaseConnection.test.js` desde `backend/` y `npx playwright test --config playwright.readonly.config.js` desde la raíz (levanta backend 4006 en modo lectura y Vite 5176, usa la base existente solo para SELECT). **No ejecutar `npm test` ni `npm run test:e2e` contra datos reales**: las suites anteriores incluyen escrituras/migraciones; usar una BD de pruebas aislada y autorizada.

**Arranque completo:** inicia MySQL desde XAMPP. En PowerShell, desde la raíz del proyecto, ejecuta `Remove-Item Env:TRAVELIA_HTTP_ONLY,Env:TRAVELIA_READ_ONLY -ErrorAction SilentlyContinue` para quitar los flags de pruebas si estuvieran definidos; después, `npm install` y `npm run dev`. Abre <http://localhost:5173> (o ejecuta `Start-Process 'http://localhost:5173'` desde otra terminal). Backend: <http://localhost:4000/api/health>. El modo completo mantiene la creación/migración/semilla aditivas heredadas, por lo que no se inició así durante la verificación segura de esta sesión. Para probar solo los endpoints académicos sin MySQL, abre otra terminal con `TRAVELIA_HTTP_ONLY=true` como se explica arriba y consulta <http://localhost:4000/api/test/countries> (sin rutas funcionales ni catálogo en ese modo).

**Dependencias:** `npm audit --omit=dev` detectó una vulnerabilidad **alta** en `react-router@6.30.6` y una **moderada** en `react-router-dom@6.30.6` (incluyen avisos de redirección abierta, SSR y ReDoS). La corrección propuesta por npm es React Router 7, actualización mayor; no se aplicó `audit fix --force`. La SPA actual no utiliza SSR y el parámetro de retorno de acceso está limitado en `frontend/src/pages/AuthPage.jsx`; esto no equivale a resolver todos los avisos. Planificar migración y pruebas de compatibilidad en otra sesión.

**Pendiente del proyecto integrador (no disponible aún):** módulos administrables de países, ciudades, atractivos, categorías, experiencias y platos; favoritos; Prisma, Zod, Swagger/OpenAPI, Jest y Supertest. La colección Postman académica de GET ya existe, pero no sustituye las pruebas funcionales de negocio. No confundir las rutas académicas con implementación de estos módulos. Antes de un despliegue público configura HTTPS, seguridad de secretos, permisos mínimos de MySQL, políticas de proveedores y un servidor de archivos estáticos para la SPA. Los resultados comprobados y las 14 capturas reales están en `SESION_03_RESULTADOS.md` y `evidencias/sesion03/`.

## 13. Dirección editorial internacional y procedencia de recursos

La navegación de `frontend/src/data/continents.js` agrupa códigos ISO del endpoint `/api/countries` en siete regiones **solo para la interfaz**. El catálogo y la búsqueda siguen usando `/api/destinations`, `/api/countries` y `/api/places`; la cobertura depende de Photon/OpenStreetMap, OpenWeather y los registros existentes. Seleccionar un continente no crea destinos ni implica fichas completas. `Explorar` filtra continente, país, ciudad/región y las categorías reales de la API; pagina los resultados cargados (9 por página). Gastronomía, selva, playas y otros temas sin categoría propia no se ofrecen como filtros falsos. Los cuatro enlaces editoriales de la portada inician búsquedas, **no crean fichas**. En `TRAVELIA_READ_ONLY=true` la búsqueda mundial está desactivada por diseño: únicamente se ven lugares ya guardados.

Tipografía: **Bree Serif** para títulos y ciudades (parecida en ritmo editorial a la Bree de referencia, pero archivo abierto independiente); **Montserrat** para menús, texto, formularios y filtros (en lugar de Clan, propietaria). Archivos WOFF2 servidos localmente desde `frontend/public/fonts/`. Bree Serif: © TypeTogether, licencia **SIL OFL 1.1** en `bree-serif-OFL.txt`; Montserrat: © Montserrat Project Authors, licencia **SIL OFL 1.1** en `OFL.txt`. No se copiaron archivos tipográficos de Perú Travel. Descargas: [Bree Serif de Fontsource](https://www.jsdelivr.com/package/npm/@fontsource/bree-serif) y [Montserrat de Fontsource](https://www.jsdelivr.com/package/npm/@fontsource/montserrat).

Fotografía internacional identificada, descargada como JPEG local a `frontend/public/images/world/` desde **Wikimedia Commons** (fuente y licencia indicadas en la interfaz y en `frontend/src/data/media.js`):

| Archivo | Lugar representado | Autor y ficha de origen | Licencia |
|---|---|---|---|
| `paris.jpg` | París, panorama desde la Torre Eiffel | [Alexander Kachkaev](https://commons.wikimedia.org/wiki/File:Panorama_from_the_Eiffel_Tower_at_the_sunset,_Paris_20_April_2013.jpg) | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| `tokyo.jpg` | Minato, Tokio | [David Kernan](https://commons.wikimedia.org/wiki/File:Minato_City,_Tokyo,_Japan.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `rome.jpg` | Coliseo de Roma | [Wilfredo Rodríguez (Wilfredor)](https://commons.wikimedia.org/wiki/File:Colosseum_of_Rome,_Italy.jpg) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `rio.jpg` | Ipanema y Leblon, Río de Janeiro | [Wilfredo Rodríguez (Wilfredor)](https://commons.wikimedia.org/wiki/File:Ipanema_and_Leblon_as_seen_from_Morro_Dois_Irm%C3%A3os,_with_Lagoa_and_Cantagalo_in_the_background,_Rio_de_Janeiro,_Brazil.jpg) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |

No se asignan resultados automáticos de Unsplash a lugares del mundo sin verificar la localización. La API `/api/photos` conserva su contrato, pero sus resultados por nombre no se publican automáticamente como si fueran fotos del sitio. Para destinos sin imagen curada se usa el marcador neutro `destination-fallback.svg` con el aviso «Fotografía no disponible». Las imágenes antiguas del catálogo y sus metadatos de autor se conservan por compatibilidad, aunque no todas las tomas de galería permiten confirmar su localización exacta sin una revisión adicional de cada ficha de origen. No se modificó la BD. La auditoría de limpieza, eliminaciones justificadas y límites de verificación están en `SESION_03_RESULTADOS.md`.

## 14. Sesión 4: CRUD académico aislado

Los módulos `attractions` y `cities` tienen CRUD **temporal en memoria**, separado de `/api/test/` y de las rutas funcionales existentes. Solo se montan al coincidir `NODE_ENV` distinto de `production`, `TRAVELIA_HTTP_ONLY=true` y `TRAVELIA_SESSION04=true`; el modo HTTP aislado no importa MySQL. El puerto habitual sigue siendo **4000**. En PowerShell, desde la raíz:

```powershell
$env:NODE_ENV='development'; $env:TRAVELIA_HTTP_ONLY='true'; $env:TRAVELIA_SESSION04='true'
npm run dev -w backend
```

En otra terminal ejecuta `node --test test/session04.test.js test/diagnostics.test.js` desde `backend/`, sin base de datos. Para Postman importa `TRAVELIA_SESION_04.postman_collection.json`, configura `baseUrl=http://localhost:4000` y ejecuta sus peticiones en orden (el ID creado se guarda en `attractionId`). `GET/POST /api/attractions`, `GET/PUT/DELETE /api/attractions/:id` y los mismos métodos en `/api/cities` están disponibles **solo en este modo**. La semilla y los nuevos registros se pierden al reiniciar; las ciudades/categorías de ejemplo no son el catálogo real. Eliminar desactiva; no se borra físicamente. Para volver al arranque normal, detén el servidor y ejecuta `Remove-Item Env:TRAVELIA_HTTP_ONLY,Env:TRAVELIA_SESSION04 -ErrorAction SilentlyContinue` (el modo normal puede iniciar migraciones MySQL: no lo uses para estas pruebas).

Resultados, límites y correspondencia de **35 capturas reales de Playwright/Fetch**: `SESION_04_RESULTADOS.md` y `evidencias/sesion04/INDICE_CAPTURAS.md`. Las imágenes denominadas `postman-*` no proceden de Postman; ver el índice para obtener capturas manuales auténticas de Postman/VS Code y la captura 36 tras autorización de publicación. `node scripts/session04-evidence.mjs` repite la colección y capturas usando el puerto alternativo 4074; requiere Chromium de Playwright ya instalado. Nunca ejecutar el test completo de backend sobre la base real.
> **Estado vigente tras reinstalar XAMPP (6/12/2026):** `travelia_bd` se creó vacía y exclusivamente con las dos migraciones Prisma existentes y `backend/prisma/seed.js`; no se recuperó ni importó ninguna base antigua. MariaDB 10.11.19 escucha en 3306; Prisma 7.10.1, backend, frontend, pruebas aisladas y restauración del respaldo nuevo se verificaron. El administrador permanente, capturas Postman Desktop y publicación GitHub siguen pendientes. [Informe actual y matriz académica](SESION_05_INFORME_ACTUAL.md). **Las indicaciones históricas que siguen (incluida importación de `ecoturismo_db`) no son instrucciones operativas para esta instalación.**

Para iniciar: arrancar MySQL en XAMPP; Apache solo para phpMyAdmin; comprobar `backend/.env` privado (`DB_NAME=DATABASE_NAME=travelia_bd`, `TRAVELIA_PRISMA_BACKEND=true`, `DB_SKIP_CREATE=true`), ejecutar `npm run dev` en la raíz y abrir `http://localhost:5173`. No ejecutar SQL heredado, `prisma migrate reset` ni importar respaldos previos. Para respaldar y validar una restauración temporal, desde `backend/`: `node scripts/backup-verify-session05.mjs`; el SQL queda fuera del repositorio. Detener Node con Ctrl+C y luego MySQL con **Stop** en XAMPP; cerrar el panel solo después. Verificar periódicamente SHA-256 y restaurar únicamente en un esquema temporal nuevo y no ocupado antes de usar un respaldo. Evitar apagar Windows o finalizar `mysqld.exe` mientras escribe. La causa original de corrupción no quedó demostrada.
> **Bloque GeoNames 10/12/2026:** con `GEONAMES_USERNAME` en `backend/.env`, `/explorar` consulta localidades por país y nombre en GeoNames directamente, con paginación y clasificación PPL*, además de countries.dev. Respuesta real Cusco PE PPLA/3941584 comprobada; no se escriben registros. El repositorio GitHub público no muestra contacto inequívoco: para habilitar Wikimedia/Overpass falta `TRAVELIA_API_CONTACT_EMAIL` privado. OpenTripMap está pendiente de registro por CAPTCHA. MariaDB no estaba accesible durante la última comprobación; cifras de BD anteriores no revalidadas.
> **Continuación:** MariaDB responde (249 países, 26 ciudades, 13 atractivos, administrador activo, tres migraciones aplicadas). GeoNames añade detalle horario/nombres verificado en Cusco. Wikimedia y Overpass NO están habilitados todavía: falta la asignación `TRAVELIA_API_CONTACT_EMAIL` en `backend/.env`; el titular debe guardarla antes de reiniciar el backend. 88/88 Node y 18/18 Playwright en bases aisladas; aceptación adicional Sesión 05 pendiente.
> **Servidor local actualizado:** `GET /api/health` HTTP 200 y `GET /api/geonames/city/3941584?country=PE` HTTP 200 (`America/Lima`). El proceso se inició con el entorno disponible, **sin** contacto Wikimedia; cuando el titular guarde `TRAVELIA_API_CONTACT_EMAIL` deberá reiniciarlo y ejecutar `npm run verify:tourism -w backend`. No publicar el contenido del entorno.
> **Estado más reciente:** Wiki/Wikidata/Commons ya aportan en `/explorar` la ficha real de Cusco (GeoNames 3941584 ↔ Wikidata Q5582862 por P1566 ↔ Wikipedia es ↔ foto Commons CC BY-SA 3.0 con autor); Overpass VK Maps sirve POI reales paginados en Cusco cuando Private.coffee devuelve error HTML. 91/91 Node, 18/18 Playwright aislado; capturas reales en `evidencias/integraciones/`. No generalizar esta verificación a todas las ciudades ni declarar producción lista: faltan las etapas pendientes, 7 avisos npm y capturas Postman Desktop.
