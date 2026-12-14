import test from 'node:test';
import assert from 'node:assert/strict';
import {PassThrough} from 'node:stream';
import {renderTripPdf} from '../src/modules/personal/tripPdf.js';

test('PDF privado produce un documento legible por visor con estructura completa',async()=>{
 const res=new PassThrough(),headers={};res.set=(key,value)=>{headers[key.toLowerCase()]=value;return res};
 const chunks=[];res.on('data',chunk=>chunks.push(chunk));
 const done=new Promise((resolve,reject)=>res.once('end',resolve).once('error',reject));
 renderTripPdf(res,{id:'41',title:'Ensayo privado',start_date:'2026-12-11',end_date:'2026-12-12',
   transport_mode:'walking',route_source:'unavailable',stops:[{name:'Cusco',position:1,country:'Perú',region:'Cusco',notes:'Visita',visit_date:'2026-12-11'}]},
 {total:'100.00',currency:'PEN',spent:'12.50',planned:'0.00',balance:'87.50',expenses:[]});
 await done;const pdf=Buffer.concat(chunks);
 assert.match(pdf.subarray(0,9).toString(),/^%PDF-1\./);
 assert.match(pdf.subarray(-50).toString(),/%%EOF/);
 assert.ok(pdf.length>900);assert.match(headers['content-type'],/application\/pdf/);
 assert.match(headers['content-disposition'],/attachment/);
 assert.equal(headers['cache-control'],'private, no-store');
});
