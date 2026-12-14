import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {mediaForDestination,verifiedWorldMedia} from '../src/data/media.js';

const city=(id,name,code)=>({id,name,country_code:code,category:'Ciudad'});

test('fotos curatoriales se asignan a identidades Prisma y nunca a previsualizaciones homónimas',async()=>{
 const cases=[
  [city('c-1','Cusco','PE'),mediaForDestination],
  [city('c-2','Arequipa','PE'),mediaForDestination],
  [city('c-3','Lima','PE'),mediaForDestination],
  [{id:'a-3',name:'Machu Picchu',country_code:'PE',category:'Historia'},mediaForDestination],
  [city('c-7','París','FR'),verifiedWorldMedia],
  [city('c-8','Roma','IT'),verifiedWorldMedia],
  [city('c-9','Madrid','ES'),verifiedWorldMedia],
  [city('c-10','Tokio','JP'),verifiedWorldMedia]
 ];
 for(const [destination,lookup] of cases){
   const media=lookup(destination);
   const image=media?.hero||media;
   assert.ok(image?.src&&image?.photoUrl&&image?.author,`${destination.id} foto con procedencia`);
   assert.ok((await readFile(new URL(`../public${image.src}`,import.meta.url))).length>1000,`${destination.id} archivo local no vacío`);
   assert.equal(lookup({...destination,preview:true}),null);
   assert.equal(lookup({...destination,country_code:'ZZ'}),null);
   assert.equal(lookup({...destination,name:'Otra localidad'}),null);
 }
 assert.equal(mediaForDestination(city('c-11','Aguas Calientes','PE')),null);
 assert.equal(mediaForDestination(city('c-9','Madrid','ES')),null);
 assert.equal(mediaForDestination(city('c-99','Ciudad de México','MX')),null);
 assert.equal(verifiedWorldMedia(city('c-99','París','FR')),null);
 assert.equal(mediaForDestination({id:'cusco',name:'Cusco',country_code:'PE',category:'Ciudad'})?.hero?.author,'Raul Varela');
});
