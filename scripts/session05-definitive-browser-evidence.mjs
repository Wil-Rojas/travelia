// Capturas REALES de phpMyAdmin local. No reconstruye ni simula su interfaz.
import {chromium} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';

const destination=path.resolve(import.meta.dirname,'../evidencias/sesion05');
await mkdir(destination,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 const base='http://127.0.0.1/phpmyadmin/index.php';
 await page.goto('http://127.0.0.1/phpmyadmin/',{waitUntil:'networkidle',timeout:25000});
 if(await page.locator('#select_server').count())await page.locator('#select_server').selectOption('1');
 await page.getByRole('link',{name:'travelia_bd',exact:true}).first().waitFor({timeout:15000});
 const structure=await page.goto(`${base}?route=/database/structure&db=travelia_bd&server=1`,{waitUntil:'networkidle',timeout:25000});
 const body=await page.locator('body').innerText();
 const found=['usuarios','paises','ciudades','atractivos','viajes','itinerarios','tokens_recuperacion','avisos_sitio','tramos_viaje'].filter(name=>body.includes(name));
 if(structure.status()!==200||found.length!==9)
  throw new Error(`phpMyAdmin no mostró la estructura definitiva completa (HTTP ${structure.status()}, título ${await page.title()}, referencias ${found.length}/9, URL ${new URL(page.url()).pathname}); no se generó una captura engañosa.`);
  await page.screenshot({path:path.join(destination,'44-phpmyadmin-estructura-instalacion-nueva.png'),fullPage:true});
 const designer=await page.goto(`${base}?route=/database/designer&db=travelia_bd&server=1`,{waitUntil:'networkidle',timeout:25000});
 const diagram=await page.locator('body').innerText();
 if(designer.status()===200&&diagram.includes('usuarios')&&diagram.includes('ciudades')&&diagram.includes('viajes')){
    await page.screenshot({path:path.join(destination,'45-phpmyadmin-relaciones-instalacion-nueva.png'),fullPage:true});
    console.log('phpMyAdmin estructura y diseñador real capturados en 44 y 45.');
  }else console.log('Estructura real capturada (44); diseñador no mostró las relaciones: capturar manualmente vista Relación en phpMyAdmin.');
 await page.goto(`${base}?route=/table/relation&db=travelia_bd&table=itinerarios&server=1`,{waitUntil:'networkidle',timeout:25000});
 const relations=await page.locator('body').innerText();
 if(relations.includes('id_viaje')&&relations.includes('id_ciudad')&&relations.includes('viajes')&&relations.includes('ciudades')){
    await page.screenshot({path:path.join(destination,'46-phpmyadmin-fk-itinerarios-instalacion-nueva.png'),fullPage:true});
    console.log('Vista de relaciones de itinerarios capturada en 46.');
 }
}finally{await browser.close();}
