// Comprobación de la interfaz pública existente; NO inicia servidores ni escribe BD.
import {chromium} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
import {mediaForDestination,verifiedWorldMedia} from '../frontend/src/data/media.js';

const frontend='http://127.0.0.1:5173',api='http://127.0.0.1:4000';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
 const health=await page.request.get(`${api}/api/health`);
 if(!health.ok())throw new Error('El backend no está disponible; no se inicia otro proceso.');
 const response=await page.request.get(`${api}/api/destinations`);
 if(!response.ok())throw new Error('El catálogo actual no está disponible.');
 const {destinations=[]}=await response.json();
 const cases=[['Cusco','PE'],['Arequipa','PE'],['Aguas Calientes','PE'],['Lima','PE'],['París','FR'],['Tokio','JP'],['Roma','IT'],['Madrid','ES'],['Ciudad de México','MX']];
 const statuses=[];
 for(const [name,code] of cases){
   const found=destinations.find(item=>item.name===name&&item.country_code===code&&item.category==='Ciudad');
   const photo=found&&(mediaForDestination(found)?.hero||verifiedWorldMedia(found));
   let imageStatus='sin foto verificada';
   if(photo){
     const result=await page.request.get(`${frontend}${photo.src}`);
     const type=result.headers()['content-type']||'';
     if(!result.ok()||!type.startsWith('image/'))throw new Error(`Archivo de ${name} no sirve una imagen: ${result.status()}`);
     imageStatus=`archivo local servido con créditos documentados (${type})`;
   }
   statuses.push({name,code,catalogId:found?.id||null,imageStatus,source:photo?.photoUrl||null});
 }
 await page.goto(`${frontend}/destinos/c-1`);
 const hero=page.locator('.detail-hero .destination-image img');
 await hero.waitFor();
 await page.waitForFunction(()=>{const img=document.querySelector('.detail-hero .destination-image img');return img?.complete&&img.naturalWidth>0});
 if(!/cusco\.webp/.test(await hero.getAttribute('src')))throw new Error('La ficha real de Cusco no usa la imagen curatorial.');
 let screenshot=null;
 if(process.argv.includes('--capture')){
   await mkdir('evidencias/integraciones',{recursive:true});
   screenshot=`evidencias/integraciones/fotografia-cusco-catalogo-real-${new Date().toISOString().replaceAll(':','-')}.png`;
   await page.screenshot({path:screenshot,fullPage:false});
 }
 console.log(JSON.stringify({database:'solo lectura HTTP',statuses,screenshot},null,2));
}finally{await browser.close();}
