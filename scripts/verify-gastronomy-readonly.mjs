// Comprobación manual reproducible contra servidores ya activos. Solo HTTP GET.
import {chromium} from '@playwright/test';

const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto('http://127.0.0.1:5173/gastronomia');
 await page.getByLabel('País de consulta').selectOption('PE');
 await page.getByRole('button',{name:'Descubrir gastronomía'}).click();
 const results=page.getByText(/resultados de esta muestra/);
 await results.waitFor({timeout:45_000});
 const count=await results.innerText();
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
 if(overflow)throw new Error('La página presenta desbordamiento horizontal a 390 px.');
 console.log(JSON.stringify({url:page.url(),title:await page.title(),country:'PE',results:count,viewport:390,horizontalOverflow:overflow,backend:'HTTP real; lectura sin escritura'}));
}finally{await browser.close()}
