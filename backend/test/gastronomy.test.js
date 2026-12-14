import test from 'node:test';
import assert from 'node:assert/strict';
import {getGastronomyDetail} from '../src/providers/gastronomyDetails.js';

const entity=id=>({mainsnak:{datavalue:{value:{id}}}});
test('ficha gastronómica: P186 y P527 son relaciones separadas, no ingredientes confirmados',async()=>{
 const prior=process.env.TRAVELIA_API_CONTACT_EMAIL,original=globalThis.fetch;
 process.env.TRAVELIA_API_CONTACT_EMAIL='qa@example.org';
 const queries=[];
 globalThis.fetch=async url=>{
   const ids=new URL(url).searchParams.get('ids');queries.push(ids);
   const body=ids==='Q919191'?{entities:{Q919191:{id:'Q919191',labels:{es:{value:'Preparación de prueba'}},
     claims:{P495:[entity('Q29')],P186:[entity('Q101')],P527:[entity('Q102')]}}}}:
     {entities:{Q101:{labels:{es:{value:'Material declarado',language:'es'}}},Q102:{labels:{es:{value:'Parte declarada',language:'es'}}}}};
   return {ok:true,status:200,headers:{get:()=> 'application/json'},json:async()=>body};
 };
 try{
   const detail=await getGastronomyDetail('Q919191','Q29');
   assert.equal(detail.countryQid,'Q29');
   assert.deepEqual(detail.related.map(row=>[row.qid,row.properties]),[['Q101',['P186']],['Q102',['P527']]]);
   assert.equal(Object.hasOwn(detail,'ingredients'),false);
   assert.deepEqual(queries,['Q919191','Q101|Q102']);
 }finally{
   globalThis.fetch=original;
   if(prior===undefined)delete process.env.TRAVELIA_API_CONTACT_EMAIL;
   else process.env.TRAVELIA_API_CONTACT_EMAIL=prior;
 }
});
