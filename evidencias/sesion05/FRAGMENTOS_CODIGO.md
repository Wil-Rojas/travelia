# Fragmentos reales para el informe (apartados 10.1 y 10.2)

**Alcance:** código de `backend/src/modules/attractions/attractions.prisma.service.js` y `attractions.prisma.controller.js`. La implementación Prisma se montó y probó solo con `TRAVELIA_SESSION05=true` en una base temporal `travelia_test_*`; `ecoturismo_db` sigue con el SQL anterior. No confundir con el servicio académico en memoria `attractions.service.js`.

## 10.1. Consultas y relaciones

```javascript
export async function getAll(filters = {}) {
  const where = {active:true};
  const name = filters.name ?? filters.nombre;
  if (name !== undefined) {
    if (typeof name !== 'string' || name.length > 160) throw new InputError('Filtro inválido');
    where.name = {contains:name};
  }
  for (const [key,alias] of [['cityId','id_ciudad'],['categoryId','id_categoria']]) {
    if (filters[key] !== undefined || filters[alias] !== undefined) where[key] = id(filters[key] ?? filters[alias]);
  }
  return prisma.attraction.findMany({where,include,orderBy:{id:'asc'}});
}
export async function getById(value) {
  const result = await prisma.attraction.findUnique({where:{id:id(value)},include});
  if (!result?.active) throw new InputError('Atractivo no encontrado',404);
  return result;
}
```

El `include` del archivo original es `{city:true,category:true}`.

## 10.1. Creación, actualización y desactivación

```javascript
export async function create(input) {
  const data = payload(input);
  await references(data);
  return prisma.attraction.create({data,include});
}
export async function update(value,input) {
  const key = id(value);
  await getById(key);
  const data = payload(input,true);
  await references(data);
  return prisma.attraction.update({where:{id:key},data,include});
}
export async function remove(value) {
  const key = id(value);
  await getById(key);
  return prisma.attraction.update({where:{id:key},data:{active:false},include});
}
```

## 10.2. Respuestas y errores

```javascript
const respond = (action, successStatus = 200) => async (req,res) => {
  try {
    const data = await action(req);
    return res.status(successStatus).json({success:true,message:'Operación realizada correctamente',data});
  } catch (error) {
    const status = {P2002:409,P2003:409,P2025:404}[error.code] ||
      ([400,404,409].includes(error.status) ? error.status : 500);
    if (status === 500) console.error('CRUD Prisma attractions:', error.code || error.name);
    return res.status(status).json({success:false,message:status === 500 ? 'Error interno' :
      error.code ? ({P2002:'Restricción única',P2003:'Referencia no válida',P2025:'Atractivo no encontrado'}[error.code]) : error.message});
  }
};
export const list = respond(req => service.getAll(req.query));
export const show = respond(req => service.getById(req.params.id));
export const create = respond(req => service.create(req.body),201);
export const update = respond(req => service.update(req.params.id,req.body));
export const remove = respond(req => service.remove(req.params.id));
```

Para citar el código exacto y actualizado en Word, consultar los dos archivos fuente antes de pegar; estos extractos no sustituyen las validaciones `payload()` y `references()`.
