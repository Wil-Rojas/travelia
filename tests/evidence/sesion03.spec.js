import {test,expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
import mysql from 'mysql2/promise';
import {randomBytes} from 'node:crypto';

const directory='evidencias/sesion03';
const shot=async(page,name)=>{
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.screenshot({path:`${directory}/${name}.png`,fullPage:true,animations:'disabled'});
};

test('capturas públicas reales y contratos académicos, sin registros personales',async({page,request})=>{
 await mkdir(directory,{recursive:true});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/');await expect(page.getByRole('heading',{name:'El mundo está por descubrir.'})).toBeVisible();
 await page.locator('.world-city').last().scrollIntoViewIfNeeded();await page.evaluate(()=>window.scrollTo(0,0));await shot(page,'01-inicio');
 await page.goto('/explorar?continente=Europa');await expect(page.getByRole('combobox',{name:'Continente'})).toHaveValue('Europa');await shot(page,'02-explorar-europa');
 await page.getByRole('combobox',{name:'Continente'}).selectOption('América del Sur');await page.getByRole('combobox',{name:'País'}).selectOption('Perú');
 await expect(page.locator('.explore-grid .destination-card').first()).toBeVisible();await shot(page,'03-filtros-reales');
 await page.getByRole('textbox',{name:'Buscar país, ciudad o lugar turístico'}).fill('Cusco');
 await expect(page.locator('.explore-grid .destination-card').first()).toBeVisible();await shot(page,'04-buscador');
 await page.goto('/destinos/cusco');await expect(page.locator('.detail-hero h1')).toHaveText('Cusco');await shot(page,'05-detalle');
 await page.locator('.weather-section').scrollIntoViewIfNeeded();await shot(page,'06-clima-disponible-o-aviso');
 await page.goto('/planificar?add=lima');await expect(page.locator('.stop-item')).toHaveCount(1);await shot(page,'07-planificador');
 await page.goto('/destinos/cusco');await page.getByRole('button',{name:/Agregar a mi viaje/}).click();await expect(page.locator('.stop-item')).toHaveCount(2);
 await page.getByRole('button',{name:'En avión',exact:true}).click();await page.getByRole('button',{name:'Calcular recorrido'}).click();
 await expect(page.locator('.air-map-marker')).toHaveCount(1);await shot(page,'08-mapa-ilustrativo');
 await page.goto('/acceso');await shot(page,'09-acceso');
 await page.getByRole('button',{name:'Crear cuenta',exact:true}).click();await shot(page,'10-registro');
 await page.setViewportSize({width:390,height:844});await page.goto('/');await shot(page,'11-inicio-movil');

 const modules=['auth','users','countries','cities','categories','attractions','experiences','dishes','weather','trips','itineraries','favorites','admin'];
 const results=[];
 for(const name of modules){const response=await request.get(`http://127.0.0.1:4005/api/test/${name}`);expect(response.status()).toBe(200);const body=await response.json();expect(body.module).toBe(name);results.push({endpoint:`GET /api/test/${name}`,status:response.status(),response:body});}
 await page.setViewportSize({width:1200,height:900});
 await page.setContent('<main style="max-width:1080px;margin:auto;font:16px/1.6 system-ui"><h1>TRAVELIA · 13 respuestas HTTP reales</h1><pre style="white-space:pre-wrap;overflow-wrap:anywhere;background:#e8f5e9;padding:24px"></pre></main>');
 await page.locator('pre').evaluate((pre,rows)=>pre.textContent=JSON.stringify(rows,null,2),results);
 await shot(page,'12-endpoints-academicos');
 expect(errors).toEqual([]);
});

test('capturas con cuentas exclusivamente de la base temporal',async({page,request})=>{
 if(!/^travelia_s03_[a-f0-9]{16}$/.test(process.env.DB_NAME||''))throw new Error('Base de pruebas no confirmada');
 await mkdir(directory,{recursive:true});
 const connection=await mysql.createConnection({host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database:process.env.DB_NAME});
 const password=randomBytes(16).toString('base64url')+'Aa!';
 const email=`evidencia-${randomBytes(6).toString('hex')}@example.test`;
 try {
  const registered=await request.post('http://127.0.0.1:4005/api/auth/register',{data:{name:'Cuenta de prueba',email,password}});
  expect(registered.status()).toBe(201);
  const account=await registered.json();
  await page.goto('/acceso');await page.getByLabel('Correo electrónico').fill(email);await page.getByLabel('Contraseña',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Ingresar a mi cuenta'}).click();
  await expect(page).toHaveURL(/mis-viajes/);await shot(page,'13-mis-viajes-prueba');
  await connection.query("UPDATE users SET role='admin' WHERE id=?",[account.user.id]);
  await page.goto('/admin/login');await page.getByLabel('Correo electrónico').fill(email);await page.getByLabel('Contraseña',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Ingresar al panel'}).click();await expect(page.getByRole('heading',{name:'Panel de control'})).toBeVisible();
  await shot(page,'14-panel-admin-prueba');
 } finally {await connection.end();}
});
