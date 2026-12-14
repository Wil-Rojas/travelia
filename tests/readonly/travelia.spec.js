import {test,expect} from '@playwright/test';
import {access,mkdir} from 'node:fs/promises';
import path from 'node:path';

test('portada TRAVELIA, API de solo lectura, imágenes, carrusel, búsqueda y móvil',async({page,request},testInfo)=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 const health=await request.get('http://127.0.0.1:4006/api/health');
 expect((await health.json()).database).toMatch(/MySQL/);
 expect((await request.post('http://127.0.0.1:4006/api/trips',{data:{}})).status()).toBe(403);
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'El mundo está por descubrir.'})).toBeVisible();
 await expect(page.locator('.travelia-destinations .destination-card')).toHaveCount(4);
 await page.locator('.travelia-destinations').scrollIntoViewIfNeeded();
 await expect.poll(()=>page.locator('.travelia-slide.active img, .travelia-destinations .destination-card img').evaluateAll(nodes=>nodes.every(image=>image.complete&&image.naturalWidth>0))).toBe(true);
 await page.locator('.world-city').last().scrollIntoViewIfNeeded();
 await expect.poll(()=>page.locator('.world-city img').evaluateAll(nodes=>nodes.every(image=>image.complete&&image.naturalWidth>0))).toBe(true);
 await page.locator('.gastronomy-banner img').scrollIntoViewIfNeeded();
 await expect.poll(()=>page.locator('.gastronomy-banner img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.screenshot({path:testInfo.outputPath('travelia-home-desktop.png'),fullPage:true});
 await page.getByRole('button',{name:'Imagen siguiente'}).click();
 await expect(page.locator('.travelia-slide.active')).toHaveCount(1);
 await page.getByRole('navigation',{name:'Navegación principal'}).getByRole('link',{name:'Destinos',exact:true}).hover();
 await expect(page.getByRole('link',{name:'Todos los destinos',exact:true})).toBeVisible();
 await page.locator('#home-search').fill('Cusco');
 await page.locator('.home-search-form button').click();
 await expect(page).toHaveURL(/explorar.*buscar=Cusco/);
 await expect(page.locator('.destination-card').first()).toBeVisible();
 await page.setViewportSize({width:390,height:844});
 await page.goto('/');
 await page.getByRole('button',{name:'Abrir menú'}).click();
 await expect(page.getByRole('navigation',{name:'Navegación principal'})).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.getByRole('button',{name:'Abrir menú'})).toHaveAttribute('aria-expanded','false');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:testInfo.outputPath('travelia-home-mobile.png'),fullPage:true});
 expect(errors).toEqual([]);
 });

test('siete regiones, países y ciudades guardadas en la API existente',async({page,request})=>{
 const directory=await (await request.get('http://127.0.0.1:4006/api/countries')).json();
 expect(directory.source).toBe('FIRST.org');
 expect(directory.countries.length).toBeGreaterThanOrEqual(249);
 await page.goto('/explorar');
 const region=page.getByRole('combobox',{name:'Continente'}),country=page.getByRole('combobox',{name:'País'});
 for(const name of ['África','América del Norte','América Central y el Caribe','América del Sur','Asia','Europa','Oceanía']){
  await region.selectOption(name);
  await expect.poll(()=>country.locator('option').count()).toBeGreaterThan(1);
 }
 await region.selectOption('América del Sur');
 await country.selectOption('Perú');
 await expect(page.getByRole('combobox',{name:'Ciudad o región disponible'}).locator('option',{hasText:'Cusco'})).toHaveCount(1);
 const cities=await (await request.get('http://127.0.0.1:4006/api/cities?country=PE')).json();
 expect(cities.cities.some(city=>city.name==='Cusco'&&city.countryCode==='PE'&&city.saved)).toBe(true);
 await page.getByRole('combobox',{name:'Ciudad o región disponible'}).selectOption('Cusco');
 await expect(page.locator('.destination-card').first()).toBeVisible();
 const evidence=path.resolve('evidencias/sesion05/50-explorar-pais-ciudad-api-lectura.png');
 await mkdir(path.dirname(evidence),{recursive:true});
 if(!await access(evidence).then(()=>true,()=>false))await page.screenshot({path:evidence,fullPage:true});
});

test('portada sin desbordamiento a 1920, 1440, 1024, 768 y 390 px',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 for(const width of [1920,1440,1024,768,390]){
  await page.setViewportSize({width,height:900});
  await page.goto('/');
  await expect(page.locator('.travelia-destinations .destination-card')).toHaveCount(4);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Desbordamiento a ${width}px`).toBe(true);
 }
 expect(errors).toEqual([]);
});

test('contratos públicos y rechazos de acceso conservados sin escribir en la base',async({request})=>{
 const api='http://127.0.0.1:4006/api';
 const integrations=await request.get(`${api}/integrations/status`);
 expect(integrations.status()).toBe(200);
 expect((await integrations.json()).openweather).toHaveProperty('enabled');
 const countries=await request.get(`${api}/countries`);
 expect(countries.status()).toBe(200);
 expect((await countries.json()).countries).toEqual(expect.arrayContaining([expect.objectContaining({code:'PE'})]));
 const list=await request.get(`${api}/destinations`);
 expect(list.status()).toBe(200);
  const cusco=(await list.json()).destinations.find(item=>item.name==='Cusco'&&item.country==='Perú');
  expect(cusco?.id).toMatch(/^c-\d+$/);
  const detail=await request.get(`${api}/destinations/${cusco.id}`);
 expect((await detail.json()).destination.name).toBe('Cusco');
 const notices=await request.get(`${api}/notices`);
 expect(notices.status()).toBe(200);
 expect((await notices.json()).notices).toBeInstanceOf(Array);
 for(const path of ['/auth/me','/trips','/admin/stats'])expect((await request.get(api+path)).status()).toBe(401);
 expect((await request.get(`${api}/weather`)).status()).toBe(400);
 expect((await request.get(`${api}/photos`)).status()).toBe(400);
 expect((await request.post(`${api}/destinations/ensure`,{data:{}})).status()).toBe(403);
});

test('navegación internacional, fuentes y estados sin imágenes inventadas',async({page,request})=>{
 await page.goto('/');
 await expect.poll(()=>page.evaluate(async()=>{await document.fonts.ready;return getComputedStyle(document.querySelector('h1')).fontFamily})).toContain('Bree Serif');
 expect(await page.evaluate(()=>getComputedStyle(document.querySelector('.travelia-topbar')).fontFamily)).toContain('Montserrat');
 const world=await page.locator('.travelia-slide img').evaluateAll(images=>images.map(image=>image.getAttribute('src')));
 expect(world).toEqual(['/images/world/paris.jpg','/images/world/tokyo.jpg','/images/world/rio.jpg']);
 await page.getByRole('link',{name:'Europa',exact:true}).first().click();
 await expect(page).toHaveURL(/continente=Europa/);
 await expect(page.getByRole('combobox',{name:'Continente'})).toHaveValue('Europa');
 await expect(page.getByRole('combobox',{name:'País'}).locator('option',{hasText:'Francia'})).toHaveCount(1);
 await page.getByRole('combobox',{name:'Continente'}).selectOption('América del Sur');
 await expect(page.getByRole('combobox',{name:'País'}).locator('option',{hasText:'Perú'})).toHaveCount(1);
 await expect(page.locator('.explore-grid .destination-card').first()).toBeVisible();
 const result=await request.get('http://127.0.0.1:4006/api/places?search=Paris');
 expect(result.status()).toBe(200);
 expect((await result.json()).places).toBeInstanceOf(Array);
});
