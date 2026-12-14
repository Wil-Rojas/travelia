import {test,expect} from '@playwright/test';

// Contrato de interfaz simulado: NO constituye evidencia de respuesta real
// de proveedores. Las capturas de red auténticas se conservan por separado.
test('capital sin coordenadas locales muestra ubicación verificada y consulta OSM voluntaria',async({page})=>{
  const city={id:'c-7',name:'París',category:'Ciudad',country_code:'FR',region:'Francia',lat:null,lon:null};
  await page.route('**/api/destinations/c-7',route=>route.fulfill({json:{destination:city}}));
  await page.route('**/api/destinations',route=>route.fulfill({json:{destinations:[city]}}));
  await page.route('**/api/tourism/destination-city/c-7',route=>route.fulfill({json:{
    geonamesId:2988507,location:{lat:48.85341,lon:2.3488,population:null,elevation:null,
      source:'GeoNames',sourceUrl:'https://www.geonames.org/2988507/',consultedAt:'2026-12-11T05:00:00Z'},
    article:{qid:'Q90',summary:'Texto de prueba de interfaz.',verifiedBy:'GeoNames 2988507 / Wikidata P1566',
      wikidataUrl:'https://www.wikidata.org/wiki/Q90',articleUrl:'https://es.wikipedia.org/?curid=8667',
      historyUrl:'https://es.wikipedia.org/w/index.php?title=Paris&action=history',language:'es',
      textLicense:'CC BY-SA 4.0',textLicenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',
      consultedAt:'2026-12-11T05:00:00Z',photo:null}}}));
  let pois=0,weather=0;
  await page.route('**/api/tourism/pois?**',route=>{pois++;return route.fulfill({json:{places:[],total:0,page:1}});});
  await page.route('**/api/weather?**',route=>{weather++;return route.fulfill({json:{source:'unavailable'}});});
  await page.goto('/destinos/c-7');
  const article=page.getByRole('region',{name:'Artículo verificado de la ciudad'});
  await expect(article.getByRole('button',{name:'Consultar Wikipedia y Commons'})).toBeVisible();
  await expect(page.getByText('Mapa pendiente de coordenadas verificadas.')).toBeVisible();
  expect(pois).toBe(0);expect(weather).toBe(0);
  await article.getByRole('button',{name:'Consultar Wikipedia y Commons'}).click();
  await expect(article.getByRole('link',{name:'Wikidata Q90'})).toBeVisible();
  await expect(page.getByText(/Coordenadas GeoNames: 48\.85341, 2\.3488/)).toBeVisible();
  await expect(page.getByRole('link',{name:'Ver ubicación'})).toHaveAttribute('href',/48\.85341.*2\.3488/);
  await expect.poll(()=>weather).toBe(1);
  expect(pois).toBe(0);
  await page.getByRole('button',{name:'Consultar lugares cercanos OSM'}).click();
  // React StrictMode de desarrollo puede montar dos veces el componente y
  // abortar la primera lectura; lo importante es no consultar antes del clic.
  await expect.poll(()=>pois).toBeGreaterThanOrEqual(1);
});

// Datos de red simulados: verifica paginación/filtros de interfaz, no proveedor.
test('POI OSM: paginar no vuelve a la primera página y filtrar reinicia paginación',async({page})=>{
  const city={id:'c-1',name:'Cusco',category:'Ciudad',country_code:'PE',region:'Perú',lat:-13.5319,lon:-71.9675};
  await page.route('**/api/destinations/c-1',route=>route.fulfill({json:{destination:city}}));
  await page.route('**/api/destinations',route=>route.fulfill({json:{destinations:[city]}}));
  await page.route('**/api/tourism/osm-references/c-1',route=>route.fulfill({json:{references:[]}}));
  const requests=[];
  await page.route('**/api/tourism/pois?**',route=>{
    const query=new URL(route.request().url()).searchParams;
    const pageNumber=Number(query.get('page')),category=query.get('category');
    requests.push({page:pageNumber,category});
    return route.fulfill({json:{places:[{id:`node/${pageNumber}`,name:`POI ${pageNumber}`,category:'Prueba UI',tag:'tourism=museum',
      sourceUrl:`https://www.openstreetmap.org/node/${pageNumber}`}],total:12,page:pageNumber,consultedAt:'2026-12-11T10:00:00Z'}});
  });
  await page.goto('/destinos/c-1');
  const nearby=page.getByRole('region',{name:'Atractivos cercanos de OpenStreetMap'});
  await expect(nearby.getByText('POI 1')).toBeVisible();
  await nearby.getByRole('button',{name:'Siguiente'}).click();
  await expect(nearby.getByText('POI 2')).toBeVisible();
  await expect(nearby.getByText('Página 2 de 2')).toBeVisible();
  await nearby.getByLabel('Filtrar puntos OSM').selectOption('patrimonio');
  await expect(nearby.getByText('Página 1 de 2')).toBeVisible();
  expect(requests.some(item=>item.page===2&&item.category==='todos')).toBe(true);
  expect(requests.some(item=>item.page===1&&item.category==='patrimonio')).toBe(true);
});

test('SEO básico: destinos identificados y rutas privadas no indexables en el cliente',async({page})=>{
  const city={id:'c-7',name:'París',country:'Francia',country_code:'FR',category:'Ciudad',lat:null,lon:null};
  await page.route('**/api/destinations/c-7',route=>route.fulfill({json:{destination:city}}));
  await page.route('**/api/destinations',route=>route.fulfill({json:{destinations:[]}}));
  await page.goto('/destinos/c-7');
  await expect(page).toHaveTitle('París, Francia | TRAVELIA');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','index,follow');
  await page.goto('/favoritos');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex,nofollow');
  await page.goto('/destinos/preview-abc');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex,nofollow');
  const robots=await page.request.get('/robots.txt');
  expect(robots.ok()).toBe(true);
  expect(await robots.text()).toContain('Disallow: /admin');
});

// Contrato de interfaz con backend simulado. La prueba HTTP real OSM se ejecuta
// por separado en verify-personal-isolated.mjs --real-osm-reference.
test('referencia OSM: selección autenticada, deduplicación visual y lectura al recargar',async({page})=>{
  const city={id:'c-1',name:'Cusco',country:'Perú',category:'Ciudad',country_code:'PE',lat:-13.5319,lon:-71.9675};
  const object={id:'node/991381335',name:'Punto OSM de prueba de interfaz',category:'Naturaleza',tag:'leisure=park',
    lat:-13.5319,lon:-71.9675,sourceUrl:'https://www.openstreetmap.org/node/991381335'};
  let stored=[],writes=0;
  await page.addInitScript(()=>localStorage.setItem('eco_token','token-simulado-solo-e2e'));
  await page.route('**/api/auth/me',route=>route.fulfill({json:{user:{id:'123',name:'Prueba E2E',role:'traveler',is_active:1}}}));
  await page.route('**/api/destinations/c-1',route=>route.fulfill({json:{destination:city}}));
  await page.route('**/api/destinations',route=>route.fulfill({json:{destinations:[city]}}));
  await page.route('**/api/weather?**',route=>route.fulfill({json:{source:'unavailable'}}));
  await page.route('**/api/tourism/pois?**',route=>route.fulfill({json:{places:[object],total:1,page:1,
    consultedAt:'2026-12-11T10:00:00Z',sourceUpdatedAt:'2026-12-11T09:00:00Z'}}));
  await page.route('**/api/tourism/osm-references/c-1',route=>{
    if(route.request().method()==='POST'){
      writes++;
      const requested=route.request().postDataJSON();
      expect(requested).toEqual({osmId:object.id});
      expect(route.request().headers().authorization).toBe('Bearer token-simulado-solo-e2e');
      stored=[{osmId:object.id,sourceUrl:object.sourceUrl,license:'ODbL 1.0',consultedAt:'2026-12-11T10:00:00Z'}];
      return route.fulfill({json:{reference:stored[0]}});
    }
    return route.fulfill({json:{references:stored}});
  });
  await page.goto('/destinos/c-1');
  const section=page.getByRole('region',{name:'Atractivos cercanos de OpenStreetMap'});
  const save=section.getByRole('button',{name:'Vincular referencia OSM a ciudad'});
  await expect(save).toBeVisible();await save.click();
  await expect(section.getByRole('button',{name:'Referencia OSM vinculada'})).toBeDisabled();
  await expect(section.getByRole('status').filter({hasText:'1 referencia(s) OSM'})).toBeVisible();
  await page.reload();
  await expect(section.getByRole('button',{name:'Referencia OSM vinculada'})).toBeDisabled();
  expect(writes).toBe(1);
});

test('interfaz de sugerencias con respuesta Prisma simulada: filtros y estado vacío honesto',async({page})=>{
  await page.route('**/api/recommendations?**',route=>{
    const params=new URL(route.request().url()).searchParams;
    if(params.get('interest')==='naturaleza')return route.fulfill({json:{items:[],interest:'naturaleza',days:3,
      methodology:'Orden determinista por categoría e indicador local destacado.',
      notice:'Sugerencias algorítmicas, no itinerario ni actividad confirmada.'}});
    return route.fulfill({json:{items:[{id:'a-1',name:'Torre Eiffel',category:'Cultura',city:'París',country:'Francia',
      reason:'Categoría Cultura del catálogo visible',route:'/destinos/a-1'}],interest:'cultura',days:3,
      methodology:'Orden determinista por categoría e indicador local destacado.',
      notice:'Sugerencias algorítmicas, no itinerario ni actividad confirmada.'}});
  });
  await page.goto('/recomendaciones');
  await page.getByLabel('País ISO (opcional)').fill('FR');
  await expect(page.getByRole('link',{name:'Torre Eiffel'})).toBeVisible();
  await expect(page.getByText(/Sugerencias algorítmicas, no itinerario/)).toBeVisible();
  await page.getByLabel('Interés').selectOption('naturaleza');
  await expect(page.getByText('No hay atractivos visibles de esta categoría para el país solicitado.')).toBeVisible();
  // El contrato HTTP real se verifica por separado con Prisma en base temporal.
});

test('clima: intervalos OpenWeather simulados distinguen horas, lluvia y muestra sin máximas diarias',async({page})=>{
 const city={id:'c-1',name:'Cusco',country:'Perú',country_code:'PE',category:'Ciudad',lat:-13.5319,lon:-71.9675};
 await page.route('**/api/destinations/c-1',route=>route.fulfill({json:{destination:city}}));
 await page.route('**/api/destinations',route=>route.fulfill({json:{destinations:[city]}}));
 await page.route('**/api/weather?**',route=>route.fulfill({json:{source:'openweather',current:{temperatureC:13,
   description:'Nubes',feelsLikeC:12,humidity:70,windKph:7,visibilityKm:8.5,
   sunriseUtc:'2026-12-11T10:00:00Z',sunsetUtc:'2026-12-11T23:00:00Z'},
   hourly:[{date:'2026-12-11',localTime:'10:00',utcTime:'2026-12-11T15:00:00Z',temperatureC:13,
     description:'Lluvia',precipitationProbabilityPercent:40,precipitationMm3h:1.25}],
   forecast:[{date:'2026-12-11',localTime:'13:00',temperatureC:14,description:'Nubes',iconUrl:null}]}}));
 await page.goto('/destinos/c-1');
  const weather=page.getByRole('region',{name:'Clima'});
 await expect(weather.getByText('Próximos intervalos de 3 horas (hasta 24 h)')).toBeVisible();
 await expect(weather.getByText('Probabilidad de precipitación: 40%')).toBeVisible();
 await expect(weather.getByText('Precipitación prevista en 3 h: 1.25 mm')).toBeVisible();
 await expect(weather.getByText(/no son máximas ni mínimas diarias/)).toBeVisible();
});

test('fotografías curatoriales en tarjetas Prisma: identidad y créditos; ciudad sin foto usa ilustración',async({page})=>{
 const destinations=[
  {id:'c-1',name:'Cusco',country:'Perú',country_code:'PE',category:'Ciudad'},
  {id:'c-7',name:'París',country:'Francia',country_code:'FR',category:'Ciudad'},
  {id:'c-11',name:'Aguas Calientes',country:'Perú',country_code:'PE',category:'Ciudad'}
 ];
 await page.route(/\/api\/destinations\?/,route=>route.fulfill({json:{destinations}}));
 await page.goto('/explorar');
 for(const [name,src] of [['Cusco','cusco-card.webp'],['París','paris.jpg']]){
   const card=page.locator('.destination-card').filter({has:page.getByRole('heading',{name})});
   const image=card.locator('img');
   await expect(image).toHaveAttribute('src',new RegExp(src.replace('.','\\.')));
   await expect.poll(()=>image.evaluate(node=>node.complete&&node.naturalWidth>0)).toBe(true);
   await expect(card.locator('.destination-photo-credit')).toBeVisible();
 }
 const unknown=page.locator('.destination-card').filter({has:page.getByRole('heading',{name:'Aguas Calientes'})});
 await expect(unknown.locator('img')).toHaveAttribute('src','/images/destination-fallback.svg');
 await expect(unknown.getByText('Sin imagen verificada')).toBeVisible();
});

test('ficha nacional con respuesta simulada: nombre e idioma localizados, zonas compactas y acceso a favoritos',async({page})=>{
 await page.route('**/api/country-info/PE**',route=>route.fulfill({json:{country:{name:'Peru',code:'PE',capital:'Lima',flag:'🇵🇪',
   languages:['Spanish'],languageCodes:[{name:'Spanish',code:'es'}],currencies:[{name:'Peruvian sol',code:'PEN'}],
   timezones:['UTC-05:00','UTC-04:00','UTC-03:00'],population:33000000,coordinates:{lat:-10,lon:-76},
   sourceUrl:'https://countries.dev/alpha/PE',consultedAt:'2026-12-11T14:00:00Z'},cities:[]}}));
 await page.goto('/explorar?pais=Per%C3%BA');
 const country=page.getByRole('region',{name:'Información del país'});
 await expect(country.getByRole('heading',{name:/Perú/})).toBeVisible();
 await expect(country.getByText('español',{exact:true})).toBeVisible();
 await expect(country.getByText(/sol peruano \(PEN\)/i)).toBeVisible();
 await expect(country.getByRole('link',{name:/Inicia sesión para guardar este país/})).toBeVisible();
 await expect(country.getByText('UTC-03:00')).toBeHidden();
 await country.getByText('Ver las 3 zonas informadas').click();
 await expect(country.getByText('UTC-03:00')).toBeVisible();
 });

// Contrato de UI con proveedor simulado: comprueba que seleccionar país no dispara SPARQL.
test('gastronomía independiente: país, carga voluntaria, búsqueda y cambio sin reutilizar resultados',async({page})=>{
  await page.route('**/api/countries',route=>route.fulfill({json:{countries:[
    {code:'PE',name:'Perú'},{code:'JP',name:'Japón'}]}}));
  const calls=[];
  await page.route('**/api/tourism/gastronomy?**',route=>{
    const params=new URL(route.request().url()).searchParams;
    calls.push({country:params.get('country'),kind:params.get('kind')});
    return route.fulfill({json:{items:[{qid:params.get('country')==='PE'?'Q123':'Q456',
      name:params.get('country')==='PE'?'Preparación de prueba Perú':'Preparación de prueba Japón',
      sourceUrl:'https://www.wikidata.org/wiki/Q123'}],source:'Wikidata'}});
  });
  await page.goto('/gastronomia');
  await expect(page).toHaveTitle('Gastronomía | TRAVELIA');
  await expect(page.getByRole('heading',{name:'Gastronomía del mundo'})).toBeVisible();
  await page.getByLabel('País de consulta').selectOption('PE');
  expect(calls).toHaveLength(0);
  await page.getByRole('button',{name:'Descubrir gastronomía'}).click();
  await expect(page.getByText('Preparación de prueba Perú')).toBeVisible();
  await page.getByLabel('Buscar alimento').fill('sin coincidencias');
  await expect(page.getByText('No se encontraron coincidencias en esta muestra.')).toBeVisible();
  await page.getByLabel('País de consulta').selectOption('JP');
  await expect(page.getByText('Preparación de prueba Perú')).toHaveCount(0);
  expect(calls).toEqual([{country:'PE',kind:'dish'}]);
  await page.getByRole('button',{name:'Descubrir gastronomía'}).click();
  await expect(page.getByText('Preparación de prueba Japón')).toBeVisible();
  expect(calls).toEqual([{country:'PE',kind:'dish'},{country:'JP',kind:'dish'}]);
});

test('gastronomía: una respuesta vacía no equivale a ausencia de cocina nacional (simulada)',async({page})=>{
 await page.route('**/api/countries',route=>route.fulfill({json:{countries:[{code:'IT',name:'Italia'}]}}));
 await page.route('**/api/tourism/gastronomy?**',route=>route.fulfill({json:{items:[],source:'Wikidata'}}));
 await page.goto('/gastronomia');
 await page.getByLabel('País de consulta').selectOption('IT');
 await page.getByRole('button',{name:'Descubrir gastronomía'}).click();
 await expect(page.getByText(/Esto no implica que el país carezca de gastronomía documentada/)).toBeVisible();
});
