# TRAVELIA · Sesión 04 — CRUD y evidencias

**Fecha:** 3 de diciembre de 2026. **Asignatura:** Plataformas para el Desarrollo de Aplicaciones, Universidad Andina del Cusco. Proyecto original `EcoTurismo_Inteligente_Web`; sin copias, sin commit/push, sin cambios SQL ni frontend en esta sesión.

## 1. Objetivos y estado inicial

El objetivo fue implementar y probar los apartados 4.1–4.5 y 5.1–5.6 del diseño REST sobre **attractions**, más un CRUD autónomo de **cities**. Inicialmente ambos módulos contenían solo `availability()` y `GET /api/test/{attractions,cities}`; los otros once diagnósticos ya existían. `app.js` configura Express sin importar SQL; `server.js` solo importa `business.js` y su base de datos cuando NO está activo `TRAVELIA_HTTP_ONLY=true`. Los archivos previos sin confirmar, incluida la sesión 3, se conservaron.

El documento titulado «Diseño de API REST, recursos, endpoints y operaciones CRUD – TRAVELIA» **no está presente como archivo en el repositorio**: se siguieron los requisitos reproducidos en el encargo; no se atribuyen al documento tablas o detalles adicionales no proporcionados.

## 2. Recursos identificados y matriz (diseñados / implementados)

| Recurso | GET colección | GET por ID | POST | PUT | DELETE | Estado |
|---|---|---|---|---|---|---|
| Attractions | `/api/attractions` | `/api/attractions/:id` | `/api/attractions` | `/api/attractions/:id` | `/api/attractions/:id` | **Implementado solo en modo académico aislado** |
| Cities | `/api/cities` | `/api/cities/:id` | `/api/cities` | `/api/cities/:id` | `/api/cities/:id` | **Implementado solo en modo académico aislado** |
| Otros 11 módulos | — | — | — | — | — | CRUD propuesto; diagnóstico anterior conservado |
| 13 módulos `/api/test/*` | GET por módulo | — | — | — | — | Diagnóstico anterior, no CRUD |

El catálogo real `/api/destinations`, `/api/countries`, `/api/trips` y las demás rutas funcionales permanecen con su contrato anterior: no se reemplazan por estos arreglos. La matriz es de alcance académico; no presenta los módulos diseñados como implementados.

## 3. Módulo seleccionado: servicio (4.1–4.2)

`backend/src/modules/attractions/{attractions.service.js,attractions.controller.js,attractions.routes.js}` mantiene la separación de responsabilidades. El arreglo local contiene cuatro **ejemplos académicos**: Sacsayhuamán, Machu Picchu, Qorikancha y Montaña de Siete Colores; no son registros verificados de la base real. Las ciudades referenciadas (`id_ciudad` 1–3) existen en la semilla académica de cities; `id_categoria` 1–2 es una referencia ficticia sin catálogo de categorías en memoria. No se publican horarios, precios ni disponibilidad.

Fragmento real del servicio:

```js
export function create(data) {
  const item = {id: nextId++, ...validate(data), activo:true};
  attractions.push(item);
  return {...item};
}
export function remove(id) {
  const item = attractions.find(item => item.id === parseId(id) && item.activo);
  if (!item) throw new AcademicError(404, 'Atractivo no encontrado');
  item.activo = false;
  return {...item};
}
```

`getAll({nombre,id_ciudad,id_categoria})` devuelve únicamente activos y aplica filtros; `getById` oculta los inactivos; `create`, `update` y `remove` asignan ID, validan, actualizan y desactivan. Se validan tipos, textos no vacíos, longitudes, booleano `activo`, identificadores seguros positivos y ciudad activa. No se acepta cambiar `id` o `activo` mediante el cuerpo. Los resultados son copias de los objetos en memoria; reiniciar Node restaura las semillas.

## 4. Controlador, rutas y registro (4.3–4.5)

Controladores reciben `req.query`, `req.params`, `req.body` y devuelven `res.status().json()` con `{success:true,message,data}`; errores de validación 400, ausencias 404 y errores inesperados 500 con mensaje genérico. Creación responde 201; las demás operaciones exitosas 200. Fragmento real:

```js
export const list = (req,res) => respond(res, () => service.getAll(req.query));
export const show = (req,res) => respond(res, () => service.getById(req.params.id));
export const create = (req,res) => respond(res, () => service.create(req.body), 201);
export const update = (req,res) => respond(res, () => service.update(req.params.id, req.body));
export const remove = (req,res) => respond(res, () => service.remove(req.params.id));
```

Cada archivo `.routes.js` exporta **dos routers independientes**: `router` para diagnóstico anterior y `crudRouter` para las cinco rutas GET, GET `/:id`, POST, PUT `/:id` y DELETE `/:id`. `backend/src/routes/index.js` monta CRUD solo si `NODE_ENV !== 'production' && TRAVELIA_HTTP_ONLY === 'true' && TRAVELIA_SESSION04 === 'true'`; después conserva el callback normal de negocio. En producción o con cualquier flag ausente: CRUD no montado (404). La ruta `/api/test/attractions` sigue en su router anterior. No se cambió el formato previo de errores globales: **JSON sintácticamente inválido** devuelve 400 con `{error:...}` desde `app.js`, no el formato del controlador, porque nunca llega a él.

## 5. Solicitudes y respuestas HTTP reales (5.1–5.6)

Ejecutadas contra Node HTTP aislado en **127.0.0.1:4074**; registro completo y códigos en `evidencias/sesion04/RESULTADOS_HTTP.json` (sin secretos). ID generado en esta ejecución: **5**; la siguiente ejecución lo reinicia. Ejemplos resumidos, no sustituyen el registro JSON:

| Apartado | Solicitud | HTTP real | Respuesta relevante |
|---|---|---:|---|
| 5.1 | GET `/api/attractions` | 200 | `success:true`, `data` arreglo de cuatro activos |
| 5.2 | GET `/api/attractions/1` | 200 | `data.id:1`, Sacsayhuamán académico |
| 5.3 | POST `/api/attractions` con Qenqo | 201 | `data.id:5`, `activo:true` |
| 5.4 | PUT `/api/attractions/5` con descripción nueva | 200 | descripción actualizada |
| 5.5 | DELETE `/api/attractions/5` | 200 | `data.activo:false` |
| 5.5 | GET `/api/attractions/5` posterior | 404 | `success:false` |
| 5.6 | POST `{ "nombre": "" }` | 400 | `success:false`, validación |
| 5.6 | GET `/api/attractions/999999` | 404 | `success:false`, inexistente |

Los filtros por nombre, ciudad y categoría dieron 200; JSON inválido y ID inválido dieron 400. Errores 500 internos tienen manejador genérico, pero **no se inyectó una falla interna artificial** para obtener una captura 500. Las imágenes 17–24 tituladas `postman-*` muestran estas respuestas reales capturadas por Chromium tras Fetch, **no son capturas de Postman**.

## 6. Postman (apartado 5) y segundo recurso (apartado 8)

`TRAVELIA_SESION_04.postman_collection.json` contiene **32 solicitudes** ordenadas, assertions de código y estructura, variables `baseUrl`, `attractionId`, `cityId`, prueba de JSON inválido y verificación de los trece diagnósticos. Los IDs se guardan desde la respuesta; la excepción de formato global para JSON inválido se prueba como `{error}`. La colección es importable, pero **Postman Desktop/Runner no se ejecutaron**. Una ejecución equivalente mediante Fetch contra el servidor aislado obtuvo **32/32** resultados HTTP previstos; imagen 26 rotulada expresamente Fetch (no Postman Runner).

`backend/src/modules/cities/{cities.service.js,cities.controller.js,cities.routes.js}` implementa listado, consulta, creación, actualización y desactivación en memoria. Tres ciudades de ejemplo solo sirven como referencias locales; la desactivación de ciudad con atractivos activos da 400 hasta desactivarlos. Se probó la creación de ciudad, actualización, asociación de atractivo, protección 400, desactivación de atractivo y ciudad, y posterior 404. No se alteró la jerarquía territorial real.

## 7. Pruebas automatizadas, errores y soluciones

| Verificación real | Resultado |
|---|---|
| `node --test test/session04.test.js test/diagnostics.test.js` desde `backend/` | **10/10 aprobadas, 0 fallidas**; entre ellas 7 subpruebas CRUD, 13 rutas de diagnóstico, opt-in ausente y producción |
| Ejecución equivalente a colección mediante Fetch | **32/32 códigos/estructura previstos**, 0 fallidos |
| `npm run check` | correcto, salida 0 |
| `npm run build` | correcto, Vite 6.4.5, salida 0; no se editó frontend |
| `git diff --check` | salida 0; avisos no bloqueantes LF/CRLF de archivos preexistentes |

Error durante generación de evidencias: Playwright requiere ruta de captura como cadena, no objeto URL; corregido con `fileURLToPath`, después se generaron los PNG. Se ajustaron los rangos de líneas para mostrar create/update/remove completos. No se ejecutaron suites de escritura MySQL; el import SQL normal nunca se realizó en la prueba de esta sesión.

## 8. Limitaciones, ejecución y evidencias

En PowerShell, desde raíz: `$env:NODE_ENV='development'; $env:TRAVELIA_HTTP_ONLY='true'; $env:TRAVELIA_SESSION04='true'; npm run dev -w backend`. Puerto habitual 4000; `baseUrl=http://localhost:4000`. El servidor académico escucha solo `127.0.0.1`. Importa la colección y ejecútala desde el inicio tras cada reinicio de Node. Para pruebas sin SQL: `node --test test/session04.test.js test/diagnostics.test.js` desde `backend/`. Para volver a generar las 35 evidencias con puerto temporal 4074: `node scripts/session04-evidence.mjs` desde raíz (sobrescribe **solo las evidencias de sesión 4**). Requiere Chromium ya instalado. `evidencias/sesion04/INDICE_CAPTURAS.md` vincula cada PNG a su apartado y explica cómo obtener manualmente las vistas auténticas de VS Code y Postman. La evidencia 16 refleja salida real de Nodemon capturada con Playwright y la 26 Fetch, no Postman Runner. La captura 36 no existe por falta de publicación autorizada. No se han certificado consistencia entre procesos múltiples, persistencia SQL, categoría real ni seguridad del CRUD como API pública: deliberadamente no existe en producción.

## 9. GitHub y conclusiones

Repositorio indicado: <https://github.com/yhampier-boop/travelia>. `git status --short` muestra muchos cambios anteriores en la copia local; esta sesión solo añadió o editó los archivos descritos. **Sin commit, push, fuerza ni alteración del historial**. Para futura publicación revisar staging selectivo del backend, la colección, README/documentación y evidencias; excluir frontend, `.env`, respaldos, `node_modules`, claves y `REFERENCIA_VISUAL.txt`. La estructura publicada anterior no fue modificada aquí ni se verificó remotamente. Pedir autorización antes de cualquier publicación; captura 36 pendiente. Conclusión: dos CRUD académicos temporales funcionales y aislados de MySQL, 13 diagnósticos conservados, 35 imágenes reales clasificadas y una colección Postman preparada, sin atribuir al software capturas que no proceden de él.
