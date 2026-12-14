# Contrato HTTP de TRAVELIA (incremental)

En el backend local: `GET /api/openapi.json` devuelve OpenAPI 3.1 y `GET /api/docs/` abre Swagger UI alojada con dependencias locales Apache-2.0 (`swagger-ui-express`/`swagger-ui-dist`). No se insertan claves en la definición. La URL `servers: /` usa el mismo origen, sin localhost codificado en producción. Prueba automatizada `backend/test/openapi.test.js` valida documento/Swagger, autentificación distinguida y ausencia de secretos; `npm run test:isolated -w backend` usa una BD temporal. **El inventario publicado es parcial**: documenta rutas principales de autenticación, catálogo, identidad turística, favoritos, viajes, presupuesto, PDF y panel; las rutas académicas `/api/test/*` solo existen en desarrollo y no forman parte de la API pública. No asumir cobertura completa de todos los endpoints ni compatibilidad productiva de proveedores por la existencia del contrato.

## Accesos y roles

- Público: lectura de catálogo, país, POI OSM bajo demanda, estado y OpenAPI. El dato de proveedor puede estar temporalmente indisponible.
- `Authorization: Bearer <JWT de viajero>`: favoritos, viajes, gastos, PDF y vínculos turísticos. Los datos de otro propietario devuelven normalmente 404; los errores comunes son 400/401/404/422/429/502/503 según operación.
- `POST /api/admin/login` devuelve sesión administrativa opaca (NO JWT), solo en memoria del servidor, distinta del JWT de viajero; usar su `Authorization: Bearer <token de administrador>` para `/api/admin/stats` y `/api/admin/catalog/*`. Nunca reutilizar el token del viajero en el panel. No guardar tokens en capturas, repositorio ni URL.
- `POST /api/tourism/osm-references/c-1` requiere `{ "osmId": "node/991381335" }`, ciudad visible con coordenadas comprobadas, POI realmente presente en la consulta Overpass cercana y cuenta iniciada. Este número se observó en **ensayo temporal de Cusco** y no garantiza disponibilidad futura. Persiste solo tipo/ID/URL/ODbL/fechas, **no** nombre/etiquetas/fotografías. No habilita favoritos ni reservas de OSM.

## Contratos mínimos reproducibles sin secretos

```http
GET /api/health HTTP/1.1
GET /api/destinations?search=Cusco HTTP/1.1
GET /api/destinations/c-1 HTTP/1.1
GET /api/tourism/osm-references/c-1 HTTP/1.1
```

Para operaciones personales importar OpenAPI en Swagger o usar la colección Postman existente con un usuario **temporal**, y configurar el token mediante el control Authorize (no en query string). El cuerpo de `POST /api/favorites` es `{ "key": "c-1" }`; solo resuelve referencias existentes y visibles. `GET /api/trips/{id}/pdf` entrega `application/pdf` exclusivamente al propietario. `POST /api/trips` requiere fechas/medio/paradas compatibles con el validador real y devuelve 201; crear y eliminar únicamente en BD aislada de pruebas. La aceptación **definitiva** de Sesión 05 y las capturas de Postman Desktop siguen abiertas; esta documentación no las reemplaza.

## Pendiente para OpenAPI completo

`GET /api/recommendations` documenta una sugerencia algorítmica limitada a atractivos visibles en catálogo Prisma. No utiliza precios, clima ni tiempos de visita; 503 cuando solo se usa el backend heredado de pruebas.

Ampliar esquemas de todos los cuerpos/respuestas, errores por endpoint, parámetros exactos de administración, moneda, rutas, fotos, clima, gastronomía/experiencias y paginación; probar cada ejemplo en BD temporal, agregar control CI de conformidad y revisar OpenAPI antes de habilitar un portal público. Probar Swagger con `NODE_ENV=production` local sin conectar a datos reales antes de considerar la documentación preparada para publicar.
