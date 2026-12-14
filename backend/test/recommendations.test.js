import test from 'node:test';
import assert from 'node:assert/strict';
import {recommendFromCatalog} from '../src/modules/recommendations/recommendations.js';

const items=[
 {id:'a-2',name:'Museo verificado',category:'Cultura',city:'Lima',country:'Perú',country_code:'PE',featured:false},
 {id:'a-1',name:'Museo destacado',category:'Historia',city:'Cusco',country:'Perú',country_code:'PE',featured:true},
 {id:'a-3',name:'Reserva catalogada',category:'Naturaleza',city:'Cusco',country:'Perú',country_code:'PE'},
 {id:'c-1',name:'Ciudad',category:'Ciudad',country:'Perú',country_code:'PE'},
 {id:'a-4',name:'Bebida sin categoría',category:'Gastronomía',country:'Perú',country_code:'PE'},
 {id:'a-5',name:'Museo oculto por catálogo',category:'Cultura',country:'Perú',country_code:'PE',preview:true}
];

test('recomendaciones deterministas: solo registros de categoría/país, sin asumir presupuesto ni tiempo',()=>{
 const result=recommendFromCatalog(items,{interest:'cultura',days:1,countryCode:'PE'});
 assert.deepEqual(result.items.map(item=>item.id),['a-1']);
 assert.match(result.notice,/Sin precios, clima, horarios/);
 assert.equal(recommendFromCatalog(items,{interest:'naturaleza',countryCode:'FR'}).items.length,0);
 assert.deepEqual(recommendFromCatalog(items,{interest:'naturaleza',days:3}).items.map(item=>item.id),['a-3']);
 assert.throws(()=>recommendFromCatalog(items,{interest:'gastronomia'}),{status:400});
 assert.throws(()=>recommendFromCatalog(items,{days:100}),{status:400});
 assert.throws(()=>recommendFromCatalog(items,{countryCode:'PE!'}),{status:400});
});
