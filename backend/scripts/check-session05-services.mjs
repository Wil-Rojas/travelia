// Integración real exclusivamente en la base temporal creada por verify-session05-temporary.mjs.
import 'dotenv/config';
import {randomBytes} from 'node:crypto';
import bcrypt from 'bcryptjs';
import {prisma,closePrisma} from '../src/config/prisma.js';
import * as countries from '../src/modules/countries/countries.prisma.service.js';
import * as cities from '../src/modules/cities/cities.prisma.service.js';
import * as dishes from '../src/modules/dishes/dishes.prisma.service.js';
import * as weather from '../src/modules/weather/weather.prisma.service.js';
import * as trips from '../src/modules/trips/trips.prisma.service.js';

if(!/^travelia_test_[a-f0-9]+$/.test(process.env.DB_NAME||'')||process.env.TRAVELIA_SEED_TEMPORARY!=='true')
  throw new Error('Integración bloqueada fuera de la base temporal aislada.');
try {
  const country=await prisma.country.findUniqueOrThrow({where:{isoCode:'PE'}});
  const city=await prisma.city.findFirstOrThrow({where:{name:'Cusco',countryId:country.id}});
  const attraction=await prisma.attraction.findFirstOrThrow({where:{cityId:city.id,active:true}});
  if(!(await countries.getAll()).some(item=>item.id===country.id)||
    !(await cities.getAll({countryId:country.id})).some(item=>item.id===city.id))throw new Error('País/ciudad sin relación.');
  if((await weather.getByCityId(city.id))!==null)throw new Error('Clima sin proveedor real inesperadamente creado.');
  let unique=false,foreign=false;
  try {await prisma.country.create({data:{name:'País duplicado de prueba',isoCode:'PE',continent:'prueba'}});}catch(error){unique=error.code==='P2002';}
  try {await prisma.attraction.create({data:{cityId:999999,categoryId:attraction.categoryId,
    name:'Referencia inválida',description:'Prueba aislada',location:'Prueba'}});}catch(error){foreign=error.code==='P2003';}
  if(!unique||!foreign)throw new Error('Restricciones única/foránea no aplicadas.');
  const dish=await dishes.create({cityId:city.id,name:'Plato sintético de test',description:'Solo prueba temporal, no catálogo público.'});
  if(!(await dishes.getAll({cityId:city.id})).some(item=>item.id===dish.id))throw new Error('Dish no listado.');
  await dishes.update(dish.id,{description:'Actualización de test.'});
  await dishes.remove(dish.id);
  if((await dishes.getAll({cityId:city.id})).some(item=>item.id===dish.id))throw new Error('Dish no desactivado.');
  const hash=await bcrypt.hash(randomBytes(32).toString('hex'),10);
  const first=await prisma.user.create({data:{firstName:'Prueba',lastName:'Aislada',email:`uno-${randomBytes(5).toString('hex')}@example.invalid`,passwordHash:hash}});
  const other=await prisma.user.create({data:{firstName:'Otra',lastName:'Prueba',email:`dos-${randomBytes(5).toString('hex')}@example.invalid`,passwordHash:hash}});
  const created=await trips.create({name:'Viaje de test aislado',stops:[{cityId:city.id,attractionId:attraction.id}]},first.id);
  if(created.itineraryStops.length!==1||!(await trips.getAll(first.id)).some(item=>item.id===created.id))throw new Error('Viaje o parada no persistida.');
  let blocked=false;
  try{await trips.getById(created.id,other.id);}catch(error){blocked=error.status===404;}
  if(!blocked)throw new Error('Acceso a viaje ajeno permitido.');
  const updated=await trips.update(created.id,{name:'Viaje modificado de test',stops:[{cityId:city.id}]},first.id);
  if(updated.itineraryStops.length!==1||updated.itineraryStops[0].attractionId!==null)throw new Error('Transacción de itinerario incorrecta.');
  console.log(JSON.stringify({base:process.env.DB_NAME,prismaReal:true,relacionPaisCiudad:true,
    platosCrud:true,climaNoInventado:true,restriccionUnicaP2002:unique,referenciaInvalidaP2003:foreign,
    viajesConTransaccion:true,itinerarioRelacionado:true,propietarioProtegido:blocked}));
} finally {await closePrisma();}
