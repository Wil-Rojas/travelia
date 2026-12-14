// Render Mermaid del esquema objetivo probado en MariaDB temporal; NO es una
// captura de Prisma Studio ni una representación de ecoturismo_db actual.
import {chromium} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import path from 'node:path';

const source=path.resolve('evidencias/sesion05/DIAGRAMA_OBJETIVO.mmd');
const destination=path.resolve('evidencias/sesion05/01-modelo-datos.png');
const code=await readFile(source,'utf8');
const browser=await chromium.launch({headless:true});
try {
  const page=await browser.newPage({viewport:{width:1900,height:1150},deviceScaleFactor:2});
  await page.setContent(`<html lang="es"><meta charset="utf-8"><style>
    body{margin:0;padding:28px;background:#fff;color:#172a20;font-family:Arial,sans-serif}
    h1{font-size:27px;margin:0 0 8px}p{margin:0 0 18px;font-size:17px;color:#52635a}
    #diagram svg{max-width:none;height:auto;display:block}
    </style><h1>TRAVELIA · diez entidades y once relaciones</h1>
    <p>Modelo objetivo en español · migración ensayada en base MariaDB temporal · no aplicado a ecoturismo_db</p>
    <div id="diagram"></div></html>`);
  await page.evaluate(async source=>{
    const {default:mermaid}=await import('https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs');
    mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:'neutral'});
    const {svg}=await mermaid.render('travelia-sesion05-er',source);
    document.getElementById('diagram').innerHTML=svg;
  },code);
  if(await page.locator('svg[aria-roledescription="error"]').count())throw new Error('Mermaid devolvió un error de sintaxis.');
  await page.screenshot({path:destination,fullPage:true});
  const size=await page.locator('#diagram svg').boundingBox();
  console.log(JSON.stringify({png:destination,renderer:'Mermaid 11 en Chromium real',diagramWidth:size.width,diagramHeight:size.height,base:'esquema Prisma ensayado en MariaDB temporal; NO ecoturismo_db'}));
} finally {await browser.close();}
