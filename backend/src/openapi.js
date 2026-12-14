// Contrato publicado de rutas de negocio efectivamente registradas. Las rutas
// /api/test/* son solo académicas/de desarrollo y NO pertenecen a esta API.
const json=(schema,required=false)=>({required,content:{'application/json':{schema}}});
const obj=(properties,required=[])=>({type:'object',properties,required});
const str={type:'string'},number={type:'number'},integer={type:'integer'};
const id={name:'id',in:'path',required:true,schema:str,description:'Identificador local de la entidad.'};
const cityId={...id,description:'Identificador de ciudad local visible, p. ej. c-1.'};
const auth={401:{$ref:'#/components/responses/Unauthorized'},404:{$ref:'#/components/responses/NotFound'}};
const op=(tag,summary,{privateRoute=false,admin=false,parameters=[],body,responses={200:{description:'Respuesta JSON'}}}={})=>({
 tags:[tag],summary,...(privateRoute?{security:[{[admin?'adminBearer':'bearerAuth']:[]}]}:{}),
 ...(parameters.length?{parameters}:{}),...(body?{requestBody:json(body,true)}:{}),
 responses:{...responses,...(privateRoute?auth:{})}
});
const paths={};
function add(path,method,operation){(paths[path]??={})[method]=operation;}

add('/api/health','get',op('Estado','Salud HTTP; el campo database indica si la conexión está inicializada.'));
add('/api/auth/register','post',op('Autenticación','Registrar viajero.',{body:obj({name:str,email:{type:'string',format:'email'},password:str},['name','email','password']),responses:{201:{description:'Usuario y token JWT'},400:{description:'Validación o cuenta existente'}}}));
add('/api/auth/login','post',op('Autenticación','Iniciar sesión de viajero.',{body:obj({email:str,password:str},['email','password']),responses:{200:{description:'Usuario y token JWT'},401:{description:'Credenciales inválidas'}}}));
add('/api/auth/me','get',op('Autenticación','Usuario de la sesión de viajero.',{privateRoute:true}));
add('/api/auth/forgot-password','post',op('Autenticación','Solicitar recuperación por correo configurado; no revela existencia de la cuenta.',{body:obj({email:{type:'string',format:'email'}},['email'])}));
add('/api/auth/reset-password','post',op('Autenticación','Restablecer contraseña mediante token de correo.',{body:obj({token:str,password:str},['token','password'])}));

add('/api/destinations','get',op('Catálogo','Buscar catálogo y previsualizaciones externas firmadas sin guardarlas.',{parameters:[
 {name:'search',in:'query',schema:str},{name:'country',in:'query',schema:str},
 {name:'city',in:'query',schema:str},{name:'category',in:'query',schema:str}]}));
add('/api/destinations/{id}','get',op('Catálogo','Consultar lugar local visible o previsualización vigente.',{parameters:[id],responses:{200:{description:'Ficha o previsualización'},404:{description:'No disponible o prueba vencida'}}}));
add('/api/destinations/ensure','post',op('Catálogo','Seleccionar explícitamente sugerencia firmada; persistencia controlada.',{body:obj({proof:str},['proof']),responses:{200:{description:'Referencia local validada'},400:{description:'Prueba inválida'}}}));
add('/api/categories','get',op('Catálogo','Listar categorías visibles.'));
add('/api/recommendations','get',op('Recomendaciones','Reglas deterministas sobre atractivos visibles; NO son tiempos, clima, precios ni reservas.',{parameters:[
 {name:'interest',in:'query',schema:{type:'string',enum:['cultura','naturaleza','aventura']}},
 {name:'countryCode',in:'query',schema:{type:'string',pattern:'^[A-Z]{2}$'}},
 {name:'days',in:'query',schema:{type:'integer',minimum:1,maximum:14}}]}));
add('/api/cities','get',op('Catálogo','Ciudades visibles; requiere backend Prisma.'));
add('/api/country-info/{code}','get',op('Catálogo','Consultar país por ISO 3166 alfa-2.',{parameters:[{name:'code',in:'path',required:true,schema:{type:'string',pattern:'^[A-Z]{2}$'}}]}));
add('/api/tourism/pois','get',op('Turismo','POI OSM cercanos bajo demanda, filtros sobre muestra limitada y atribución ODbL.',{parameters:[
 {name:'lat',in:'query',required:true,schema:number},{name:'lon',in:'query',required:true,schema:number},
 {name:'page',in:'query',schema:{type:'integer',minimum:1,maximum:5}},
 {name:'category',in:'query',schema:{type:'string',enum:['todos','gastronomia','naturaleza','patrimonio']}}]}));
add('/api/tourism/identity/city/{id}','get',op('Turismo','Leer vínculo GeoNames/Wikidata de ciudad local.',{parameters:[cityId]}));
add('/api/tourism/identity/city/{id}','post',op('Turismo','Verificar identidad GeoNames/Wikidata por proveedor antes de guardar.',{privateRoute:true,parameters:[cityId],responses:{200:{description:'Vínculo CC BY 4.0/CC0'},409:{description:'Identidad incompatible'},422:{description:'No verificable'},503:{description:'Proveedor temporalmente inaccesible'}}}));
add('/api/tourism/osm-references/{id}','get',op('Turismo','Listar referencias OSM segregadas (sin copiar etiquetas).',{parameters:[cityId]}));
add('/api/tourism/osm-references/{id}','post',op('Turismo','Verificar objeto presente en radio de ciudad; guardar solo tipo/ID/URL y licencia.',{
 privateRoute:true,parameters:[cityId],body:obj({osmId:{type:'string',pattern:'^(node|way|relation)/[1-9][0-9]*$'}},['osmId']),
 responses:{200:{description:'Referencia ODbL vinculada'},400:{description:'ID inválido'},409:{description:'Vinculado a otra ciudad'},422:{description:'Sin coordenadas o POI no verificado'},503:{description:'Overpass no disponible'}}}));

add('/api/favorites','get',op('Favoritos','Listar favoritos propios con búsqueda, tipo y paginación.',{privateRoute:true,parameters:[
 {name:'q',in:'query',schema:str},{name:'category',in:'query',schema:{type:'string',enum:['pais','ciudad','atractivo']}},
 {name:'page',in:'query',schema:{type:'integer',minimum:1}}]}));
add('/api/favorites/status','get',op('Favoritos','Comprobar favorito del usuario por clave local o referencia externa ya persistida.',{privateRoute:true,parameters:[{name:'key',in:'query',required:true,schema:str}]}));
add('/api/favorites','post',op('Favoritos','Guardar país, ciudad o atractivo ya visible; no admite datos turísticos arbitrarios.',{
 privateRoute:true,body:obj({key:str},['key']),responses:{201:{description:'Favorito propio o previamente existente'},400:{description:'Referencia inválida'},404:{description:'No visible'}}}));
add('/api/favorites/{id}','delete',op('Favoritos','Eliminar favorito propio.',{privateRoute:true,parameters:[id],responses:{204:{description:'Eliminado'}}}));
add('/api/trips','get',op('Viajes','Listar viajes propios.',{privateRoute:true}));
add('/api/trips','post',op('Viajes','Crear viaje privado con paradas verificadas.',{privateRoute:true,body:obj({title:str,startDate:{type:'string',format:'date'},endDate:{type:'string',format:'date'},mode:str,stops:{type:'array',items:{type:'object'}}},['title','stops']),responses:{201:{description:'Viaje propio creado'},400:{description:'Datos inválidos'}}}));
add('/api/trips/{id}','get',op('Viajes','Consultar viaje propio; otros propietarios reciben 404.',{privateRoute:true,parameters:[id]}));
add('/api/trips/{id}','put',op('Viajes','Editar viaje propio.',{privateRoute:true,parameters:[id],body:obj({title:str,stops:{type:'array',items:{type:'object'}}})}));
add('/api/trips/{id}','delete',op('Viajes','Eliminar viaje propio.',{privateRoute:true,parameters:[id],responses:{204:{description:'Eliminado'}}}));
add('/api/trips/{id}/budget','get',op('Presupuesto','Consultar presupuesto y gastos propios.',{privateRoute:true,parameters:[id]}));
add('/api/trips/{id}/budget','put',op('Presupuesto','Guardar total y moneda base del presupuesto.',{privateRoute:true,parameters:[id],body:obj({total:{type:'string',pattern:'^[0-9]+(\\.[0-9]{1,2})?$'},currency:{type:'string',minLength:3,maxLength:3}},['total','currency'])}));
add('/api/trips/{id}/expenses','post',op('Presupuesto','Registrar gasto original; si difiere moneda base conserva tasa y fecha.',{
 privateRoute:true,parameters:[id],body:obj({amount:str,currency:str,category:str,description:str,planned:{type:'boolean'}},['amount','currency','category','description']),responses:{201:{description:'Gasto propio persistido'}}}));
add('/api/trips/{id}/pdf','get',op('Viajes','Descargar PDF del viaje propio.',{privateRoute:true,parameters:[id],responses:{200:{description:'PDF',content:{'application/pdf':{schema:{type:'string',format:'binary'}}}}}}));
add('/api/admin/login','post',op('Administración','Crear sesión administrativa independiente.',{body:obj({email:str,password:str},['email','password'])}));
add('/api/admin/logout','post',op('Administración','Revocar sesión administrativa; operación idempotente.',{responses:{204:{description:'Sesión revocada o ya expirada'}}}));
add('/api/admin/me','get',op('Administración','Consultar cuenta administrativa de la sesión actual.',{privateRoute:true,admin:true}));
add('/api/admin/activity','post',op('Administración','Registrar actividad y renovar el plazo de inactividad de la sesión.',{privateRoute:true,admin:true}));
add('/api/admin/stats','get',op('Administración','Estadísticas agregadas; requiere sesión administrativa.',{privateRoute:true,admin:true}));
add('/api/admin/catalog/status','get',op('Administración','Conteos agregados y estado de catálogo.',{privateRoute:true,admin:true}));
const adminCatalogType={name:'type',in:'path',required:true,schema:{type:'string',enum:['countries','cities','categories','attractions','experiences','dishes','weather']}};
add('/api/admin/catalog/{type}','get',op('Administración','Consultar catálogo administrativo filtrado/paginado.',{privateRoute:true,admin:true,parameters:[adminCatalogType,
 {name:'page',in:'query',schema:{type:'integer',minimum:1,maximum:10000}},
 {name:'search',in:'query',schema:{type:'string',maxLength:120}},
 {name:'visibility',in:'query',schema:{type:'string',enum:['all','visible','hidden']}},
 {name:'country',in:'query',schema:{type:'string',pattern:'^[A-Za-z]{2}$'}},
 {name:'region',in:'query',description:'Solo para países.',schema:{type:'string',maxLength:60}}]}));
add('/api/admin/catalog/{type}/{id}/active','patch',op('Administración','Cambiar visibilidad sin eliminar datos (excluye weather).',{
 privateRoute:true,admin:true,parameters:[adminCatalogType,id],body:obj({active:{type:'boolean'}},['active'])}));
add('/api/admin/catalog/sync/countries','post',op('Administración','Sincronizar países bajo demanda y límites del proveedor.',{privateRoute:true,admin:true}));
add('/api/admin/catalog/sync/cities','post',op('Administración','Buscar y sincronizar una ciudad en país ISO.',{
 privateRoute:true,admin:true,body:obj({search:{type:'string',minLength:2,maxLength:80},countryCode:{type:'string',pattern:'^[A-Z]{2}$'}},['search','countryCode'])}));
add('/api/admin/users','get',op('Administración','Consultar usuarios sin contraseñas ni hashes.',{privateRoute:true,admin:true,parameters:[
 {name:'page',in:'query',schema:{type:'integer',minimum:1}},{name:'search',in:'query',schema:{type:'string',maxLength:120}}]}));
add('/api/admin/users/{id}/active','patch',op('Administración','Activar o desactivar usuario; el propio administrador no puede desactivarse.',{
 privateRoute:true,admin:true,parameters:[id],body:obj({is_active:{type:'boolean'}},['is_active'])}));
add('/api/admin/notices','get',op('Administración','Listar avisos del panel.',{privateRoute:true,admin:true,parameters:[{name:'page',in:'query',schema:{type:'integer',minimum:1}}]}));
const noticeBody=obj({title:{type:'string',minLength:3,maxLength:160},content:{type:'string',minLength:3,maxLength:5000},is_active:{type:'boolean'}},['title','content','is_active']);
add('/api/admin/notices','post',op('Administración','Crear aviso, borrador o publicado.',{privateRoute:true,admin:true,body:noticeBody,responses:{201:{description:'Aviso creado'}}}));
add('/api/admin/notices/{id}','put',op('Administración','Actualizar aviso existente.',{privateRoute:true,admin:true,parameters:[id],body:noticeBody}));

export const openApi={openapi:'3.1.0',info:{title:'TRAVELIA · API REST',version:'0.1.0',
 description:'Contrato incremental de rutas reales. No documenta disponibilidad ni datos externos garantizados. Las rutas /api/test/* son exclusivas de desarrollo.'},
 servers:[{url:'/',description:'Mismo origen que la documentación'}],tags:['Estado','Autenticación','Catálogo','Recomendaciones','Turismo','Favoritos','Viajes','Presupuesto','Administración'].map(name=>({name})),
 paths,components:{securitySchemes:{bearerAuth:{type:'http',scheme:'bearer',bearerFormat:'JWT',description:'JWT de viajero; no usar en panel administrativo.'},
  adminBearer:{type:'http',scheme:'bearer',description:'Token administrativo OPACO, solo en memoria del servidor, separado del JWT de viajero.'}},
 schemas:{Error:obj({error:str},['error'])},responses:{Unauthorized:{description:'JWT ausente o vencido',content:{'application/json':{schema:{$ref:'#/components/schemas/Error'}}}},
 NotFound:{description:'Entidad no visible o ajena al usuario',content:{'application/json':{schema:{$ref:'#/components/schemas/Error'}}}}}}};
