// Semilla para base temporal; definitiva solo DESPUÉS del corte autorizado.
import 'dotenv/config';
import { prisma, closePrisma } from '../src/config/prisma.js';

if (!((process.env.TRAVELIA_SEED_TEMPORARY === 'true' && /^travelia_(test|temp)_/.test(process.env.DB_NAME || '')) ||
      (process.env.TRAVELIA_PRISMA_CUTOVER_APPROVED === 'travelia_bd' && process.env.DB_NAME === 'travelia_bd'))) {
  console.error('Semilla bloqueada: requiere base temporal de prueba o corte definitivo autorizado.');
  process.exitCode = 1;
} else {
  const countries = [
    ['Perú','PE','América del Sur'], ['Chile','CL','América del Sur'],
    ['Argentina','AR','América del Sur'], ['Brasil','BR','América del Sur'],
    ['Francia','FR','Europa'], ['Italia','IT','Europa'],
    ['España','ES','Europa'], ['Japón','JP','Asia']
  ];
  const cities = [
    ['Cusco','PE',-13.5319,-71.9675],['Arequipa','PE',-16.4090,-71.5375],['Lima','PE',-12.0464,-77.0428],['Santiago','CL'],
    ['Buenos Aires','AR'],['Río de Janeiro','BR'],['París','FR'],
    ['Roma','IT'],['Madrid','ES'],['Tokio','JP'],
    ['Aguas Calientes','PE'] // Localidad cercana a Machu Picchu; no es Cusco.
  ];
  const categories = ['Cultura','Historia','Naturaleza','Aventura','Gastronomía'];
  const attractions = [
    ['Sacsayhuamán','Cusco','PE','Historia'],
    ['Qorikancha','Cusco','PE','Historia'],
    ['Machu Picchu','Aguas Calientes','PE','Historia'],
    ['Monasterio de Santa Catalina','Arequipa','PE','Historia'],
    ['Torre Eiffel','París','FR','Cultura'],
    ['Coliseo de Roma','Roma','IT','Historia'],
    ['Cristo Redentor','Río de Janeiro','BR','Cultura'],
    ['Templo Sensō-ji','Tokio','JP','Historia']
  ];
  try {
    for (const [name,isoCode,continent] of countries)
      await prisma.country.createMany({ data: [{name,isoCode,continent}], skipDuplicates: true });
    for (const [name,code,latitude,longitude] of cities) {
      const country = await prisma.country.findUniqueOrThrow({where:{isoCode:code}});
      // Unicidad lógica por país/nombre; evita sobrescribir localidades existentes.
      if (!await prisma.city.findFirst({where:{name,countryId:country.id}}))
        await prisma.city.create({data:{name,countryId:country.id,
          ...(latitude===undefined?{}:{latitude,longitude}),
          featured:code==='PE'&&['Cusco','Arequipa','Lima','Aguas Calientes'].includes(name)}});
      // La portada selecciona cuatro ciudades del catálogo peruano ya sembrado.
      if (code==='PE'&&['Cusco','Arequipa','Lima','Aguas Calientes'].includes(name))
        await prisma.city.updateMany({where:{name,countryId:country.id,provider:'catalog',featured:false},data:{featured:true}});
    }
    for (const name of categories) {
      const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
      await prisma.category.createMany({data:[{name,slug}],skipDuplicates:true});
    }
    for (const [name,cityName,code,categoryName] of attractions) {
      const city=await prisma.city.findFirstOrThrow({where:{name:cityName,country:{isoCode:code}}});
      const category=await prisma.category.findUniqueOrThrow({where:{name:categoryName}});
      if (!await prisma.attraction.findFirst({where:{name,cityId:city.id}}))
        await prisma.attraction.create({data:{name,cityId:city.id,categoryId:category.id,
          description:`Atractivo turístico: ${name}.`,
          location:name==='Machu Picchu'?'Machu Picchu, Urubamba, Perú':`${cityName}, ${code}`,
          ...(name==='Machu Picchu'?{latitude:-13.1631,longitude:-72.5450}:{})}});
    }
    console.log('Semilla geográfica insertada sin clima, precios ni usuarios; base:',process.env.DB_NAME);
  } catch (error) {
    console.error('La semilla temporal no pudo finalizar:', error.code || error.name);
    process.exitCode = 1;
  } finally { await closePrisma(); }
}
