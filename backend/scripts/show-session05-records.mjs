// Alternativa de SOLO LECTURA a Prisma Studio. No muestra hashes, correos,
// usuarios, tokens, avisos privados ni URL de conexión.
import 'dotenv/config';
import {prisma,closePrisma} from '../src/config/prisma.js';
if(process.env.DB_NAME!=='travelia_bd'&&!/^travelia_test_[a-f0-9]+$/.test(process.env.DB_NAME||''))
  throw new Error('Selecciona travelia_bd o una base temporal de ensayo.');
try{
  const [countries,cities,categories,attractions,users,trips]=await Promise.all([
    prisma.country.count(),prisma.city.count(),prisma.category.count(),prisma.attraction.count(),prisma.user.count(),prisma.trip.count()
  ]);
  console.log('Base:',process.env.DB_NAME,'· registros:',JSON.stringify({paises:countries,ciudades:cities,categorias:categories,atractivos:attractions,usuarios:users,viajes:trips}));
  const places=await prisma.attraction.findMany({take:8,orderBy:{id:'asc'},select:{id:true,name:true,city:{select:{name:true,country:{select:{name:true}}}},category:{select:{name:true}}}});
  console.table(places.map(place=>({id:place.id,atractivo:place.name,ciudad:place.city.name,pais:place.city.country.name,categoria:place.category.name})));
}finally{await closePrisma();}
