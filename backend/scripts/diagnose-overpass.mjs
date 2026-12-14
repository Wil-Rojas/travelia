// Consulta pequeña y acotada; nunca imprime el User-Agent ni secretos.
import 'dotenv/config';
import {tourismUserAgent} from '../src/providers/tourismContact.js';
if(!tourismUserAgent())throw new Error('Contacto no configurado.');
const query='[out:json][timeout:10];node["tourism"="museum"](around:250,-13.5319,-71.9675);out 5;';
const endpoint=process.argv.includes('--vk')?'https://maps.vk.com/osm/tools/overpass/api/interpreter':'https://overpass.private.coffee/api/interpreter';
const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20_000);
try{
  const response=await fetch(endpoint,{
    method:'POST',headers:{'User-Agent':tourismUserAgent(),'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8'},
    body:new URLSearchParams({data:query}),signal:controller.signal});
  const body=await response.text();
  let count=null;
  if(response.ok)try{count=JSON.parse(body).elements?.length??null;}catch{}
  const title=body.match(/<title>([^<]{1,100})<\/title>/i)?.[1]||null;
  const remarks=[...body.matchAll(/<p>([\s\S]*?)<\/p>/gi)].map(match=>match[1].replace(/<[^>]*>/g,' ').replace(/[^\x20-\x7e]/g,' ').slice(0,220))
    .filter(text=>!/[@]/.test(text)).slice(0,3);
  console.log(JSON.stringify({provider:process.argv.includes('--vk')?'Overpass VK Maps':'Overpass Private.coffee',http:response.status,contentType:response.headers.get('content-type'),bytes:body.length,count,title,remarks}));
}catch(error){console.log(JSON.stringify({provider:process.argv.includes('--vk')?'Overpass VK Maps':'Overpass Private.coffee',error:error.name,cause:error.cause?.code||null}));process.exitCode=1;}
finally{clearTimeout(timer);}
