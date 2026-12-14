// Capturas auténticas del navegador local. No son evidencia Postman Desktop.
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const folder='evidencias/integraciones';
await mkdir(folder,{recursive:true});
const stamp=new Date().toISOString().replace(/[:.]/g,'-');
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1365,height:900},deviceScaleFactor:1});
try{
  if(process.argv.includes('--international')){
    const captures=[];
    for(const [id,city,qid] of [['c-7','paris','Q90'],['c-10','tokio','Q1490']]){
      await page.goto(`http://127.0.0.1:5173/destinos/${id}`);
      const section=page.getByRole('region',{name:'Artículo verificado de la ciudad'});
      await section.getByRole('button',{name:'Consultar Wikipedia y Commons'}).click();
      await section.getByRole('link',{name:`Wikidata ${qid}`}).waitFor({timeout:40000});
      if(city==='tokio'){
        const photo=section.locator('img');
        await photo.scrollIntoViewIfNeeded();
        await photo.evaluate(img=>img.decode());
        const gallery=page.locator('.gallery-section img').first();
        await gallery.scrollIntoViewIfNeeded();
        await gallery.evaluate(img=>img.decode());
      }
      const path=join(folder,`destino-${city}-wikimedia-real-${stamp}.png`);
      await page.screenshot({path,fullPage:true});
      captures.push({city,qid,path});
    }
    console.log(JSON.stringify({captures,kind:'Playwright navegador; NO Postman Desktop'}));
    process.exitCode=0;
  }else{
  await page.goto('http://127.0.0.1:5173/explorar?pais=Per%C3%BA');
  await page.getByRole('region',{name:'Información del país'}).getByRole('searchbox',{name:/Buscar ciudades/}).fill('Cusco');
  await page.getByRole('heading',{name:/Localidades de GeoNames/}).waitFor();
  await page.getByRole('button',{name:'Zona horaria y nombres'}).first().click();
  await page.getByText(/Zona horaria: America\/Lima/).waitFor({timeout:25000});
  await page.getByRole('button',{name:'Wikipedia verificada'}).first().click();
  await page.getByRole('link',{name:'Wikidata Q5582862'}).waitFor({timeout:40000});
  await page.locator('.country-info .tourism-article img').first().waitFor({timeout:15000});
  const geo=join(folder,`geonames-cusco-real-${stamp}.png`);
  await page.screenshot({path:geo,fullPage:true});
  await page.goto('http://127.0.0.1:5173/destinos/c-1');
  await page.getByRole('region',{name:'Artículo verificado de la ciudad'}).getByRole('button',{name:'Consultar Wikipedia y Commons'}).click();
  await page.getByRole('region',{name:'Artículo verificado de la ciudad'}).getByRole('link',{name:'Wikidata Q5582862'}).waitFor({timeout:40000});
  const destination=join(folder,`destino-cusco-wikimedia-real-${stamp}.png`);
  await page.screenshot({path:destination,fullPage:true});
  await page.getByRole('heading',{name:'Atractivos y servicios identificados'}).waitFor();
  let osm=null;
  try{
    await page.getByRole('link',{name:'Objeto OSM'}).first().waitFor({timeout:25_000});
    osm=join(folder,`overpass-cusco-real-${stamp}.png`);
    await page.screenshot({path:osm,fullPage:true});
  }catch{/* No capturar una ausencia como si fuera una respuesta Overpass exitosa. */}
  console.log(JSON.stringify({geo,destination,osm,kind:'Playwright navegador; NO Postman Desktop'}));
  }
}finally{await browser.close();}
