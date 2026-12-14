// Ensayo de instalación/uso offline de la compilación local; sin BD ni APIs.
import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:net';
import {chromium} from '@playwright/test';
import {createRequire} from 'node:module';
import path from 'node:path';
import assert from 'node:assert/strict';

const listener=createServer();await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));
const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
const require=createRequire(import.meta.url);
const vite=path.join(path.dirname(require.resolve('vite/package.json')),'bin/vite.js');
const child=spawn(process.execPath,[vite,'preview','--host','127.0.0.1','--port',String(port),'--strictPort'],
 {cwd:path.resolve('frontend'),stdio:'ignore'});
let browser;
try{
 const origin=`http://127.0.0.1:${port}`;
 let ready=false;
 for(let n=0;n<60;n++){try{if((await fetch(origin)).ok){ready=true;break}}catch{}
   await new Promise(resolve=>setTimeout(resolve,250));}
 assert.ok(ready,'Vite preview no inició.');
 browser=await chromium.launch({headless:true});const context=await browser.newContext({serviceWorkers:'allow'});
 const page=await context.newPage();await page.goto(origin);
 const manifest=await (await page.request.get(`${origin}/manifest.webmanifest`)).json();
 assert.equal(manifest.name,'TRAVELIA — Explora y planifica');
 for(const icon of manifest.icons)assert.equal((await page.request.get(`${origin}${icon.src}`)).status(),200);
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker?.controller),{timeout:15_000});
 const cache=await page.evaluate(async()=>{
  const names=await caches.keys();const entries=[];
  for(const name of names)for(const request of await (await caches.open(name)).keys())entries.push(new URL(request.url).pathname);
  return {names,entries};
 });
 assert.ok(cache.entries.includes('/offline.html'));
 assert.ok(cache.entries.every(entry=>!entry.startsWith('/api/')&&!entry.startsWith('/admin')&&!entry.startsWith('/mis-viajes')));
 await context.setOffline(true);
 await page.goto(`${origin}/explorar`);
 assert.match(await page.title(),/Sin conexión/);
 assert.match(await page.locator('main').innerText(),/No mostramos información antigua/);
 console.log(JSON.stringify({manifest:true,icons:manifest.icons.length,serviceWorker:true,offline:true,
   privateApiCached:false,cacheEntries:cache.entries.length,providerCalls:0}));
}finally{if(browser)await browser.close();
 if(process.platform==='win32')spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore'});
 else child.kill('SIGTERM');}
