import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../src/app.js';
import {diagnosticModules} from '../src/modules/diagnostics/diagnostics.service.js';

async function withApp(mode, callback) {
  const previous = {NODE_ENV:process.env.NODE_ENV,TRAVELIA_HTTP_ONLY:process.env.TRAVELIA_HTTP_ONLY,TRAVELIA_SESSION04:process.env.TRAVELIA_SESSION04};
  Object.assign(process.env, mode);
  const server = createApp().listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const send = async (method, path, body) => {
    const response = await fetch(base + path, {method, headers:body === undefined ? {} : {'Content-Type':'application/json'}, body:body === undefined ? undefined : JSON.stringify(body)});
    return {status:response.status, json:await response.json()};
  };
  try { await callback(send, base); }
  finally {
    await new Promise(resolve => server.close(resolve));
    for (const [key,value] of Object.entries(previous)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
  }
}

test('CRUD académico en memoria y 13 diagnósticos sin SQL', async t => {
  await withApp({NODE_ENV:'development',TRAVELIA_HTTP_ONLY:'true',TRAVELIA_SESSION04:'true'}, async (send,base) => {
    const path='/api/attractions';
    const payload={id_ciudad:1,id_categoria:1,nombre:'Qenqo',descripcion:'Referencia académica',ubicacion:'Cusco, Perú',recomendaciones:'Consultar fuentes',imagen_url:'',activo:true};
    await t.test('listar semilla y consultar ID', async () => {
      const list=await send('GET',path);assert.equal(list.status,200);assert.equal(list.json.data.length,4);
      assert.equal((await send('GET',path+'/1')).json.data.id,1);
    });
    let created;
    await t.test('crear con ID único y mantener datos entre peticiones', async () => {
      const first=await send('POST',path,payload);assert.equal(first.status,201);created=first.json.data;
      const second=await send('POST',path,payload);assert.equal(second.status,201);assert.notEqual(created.id,second.json.data.id);
      assert.deepEqual((await send('GET',path+'/'+created.id)).json.data,created);
    });
    await t.test('filtros nombre ciudad categoría y validación', async () => {
      for (const query of ['nombre=Qenqo','id_ciudad=1','id_categoria=1']) assert.ok((await send('GET',path+'?'+query)).json.data.some(item=>item.id===created.id));
      assert.equal((await send('GET',path+'?id_ciudad=abc')).status,400);
      assert.equal((await send('POST',path,{nombre:''})).status,400);
      assert.equal((await send('POST',path,{...payload,id_ciudad:999})).status,400);
      assert.equal((await send('POST',path,{...payload,id_categoria:'1'})).status,400);
    });
    await t.test('actualizar, desactivar y ocultar recurso', async () => {
      assert.equal((await send('PUT',path+'/'+created.id,{...payload,descripcion:'Actualizada'})).json.data.descripcion,'Actualizada');
      const removed=await send('DELETE',path+'/'+created.id);assert.equal(removed.status,200);assert.equal(removed.json.data.activo,false);
      assert.equal((await send('GET',path+'/'+created.id)).status,404);
      assert.equal((await send('GET',path)).json.data.some(item=>item.id===created.id),false);
      assert.equal((await send('DELETE',path+'/'+created.id)).status,404);
    });
    await t.test('IDs inexistentes, inválidos y JSON inválido', async () => {
      assert.equal((await send('GET',path+'/999999')).status,404);
      assert.equal((await send('GET',path+'/abc')).status,400);
      const response=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:'{invalid'});
      assert.equal(response.status,400);
    });
    await t.test('CRUD de ciudades y referencias existentes', async () => {
      assert.equal((await send('GET','/api/cities')).status,200);
      assert.equal((await send('GET','/api/cities/1')).json.data.id,1);
      const city=await send('POST','/api/cities',{nombre:'Ciudad académica'});assert.equal(city.status,201);
      const id=city.json.data.id;
      assert.equal((await send('PUT','/api/cities/'+id,{nombre:'Ciudad de prueba'})).json.data.nombre,'Ciudad de prueba');
      const linked=await send('POST',path,{...payload,id_ciudad:id});assert.equal(linked.status,201);
      assert.equal((await send('DELETE','/api/cities/'+id)).status,400);
      assert.equal((await send('DELETE',path+'/'+linked.json.data.id)).status,200);
      assert.equal((await send('DELETE','/api/cities/'+id)).json.data.activo,false);
      assert.equal((await send('GET','/api/cities/'+id)).status,404);
      assert.equal((await send('POST',path,{...payload,id_ciudad:id})).status,400);
      assert.equal((await send('POST','/api/cities',{nombre:''})).status,400);
    });
    await t.test('13 rutas académicas intactas', async () => {
      for (const module of diagnosticModules) {const result=await send('GET','/api/test/'+module);assert.equal(result.status,200);assert.equal(result.json.module,module);}
    });
  });
});

test('CRUD ausente sin opt-in y en producción', async () => {
  for (const mode of [
    {NODE_ENV:'development',TRAVELIA_HTTP_ONLY:'true',TRAVELIA_SESSION04:'false'},
    {NODE_ENV:'development',TRAVELIA_HTTP_ONLY:'false',TRAVELIA_SESSION04:'true'},
    {NODE_ENV:'production',TRAVELIA_HTTP_ONLY:'true',TRAVELIA_SESSION04:'true'}
  ]) await withApp(mode, async send => {
    for (const resource of ['attractions','cities']) for (const method of ['GET','POST','PUT','DELETE'])
      assert.equal((await send(method,`/api/${resource}${['PUT','DELETE'].includes(method)?'/1':''}`)).status,404);
  });
});
