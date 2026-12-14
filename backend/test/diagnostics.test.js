import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../src/app.js';
import {diagnosticModules} from '../src/modules/diagnostics/diagnostics.service.js';

test('aplicación HTTP y trece rutas académicas sin importar ni consultar MySQL', async () => {
  const app=createApp({clientUrl:'http://localhost:5173'});
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  const base=`http://127.0.0.1:${server.address().port}`;
  try {
    const root=await fetch(base);
    assert.equal(root.status,200);
    assert.deepEqual(await root.json(),{success:true,message:'API REST de TRAVELIA funcionando correctamente'});
    const health=await fetch(`${base}/api/health`);
    assert.equal(health.status,200);
    assert.equal((await health.json()).ok,true);
    for (const module of diagnosticModules) {
      const response=await fetch(`${base}/api/test/${module}`);
      assert.equal(response.status,200,module);
      const result=await response.json();
      assert.equal(result.success,true);
      assert.equal(result.module,module);
      assert.equal(result.mode,'test');
    }
    const missing=await fetch(`${base}/api/test/inexistente`);
    assert.equal(missing.status,404);
    assert.deepEqual(await missing.json(),{error:'Endpoint no encontrado.'});
    const options=await fetch(`${base}/api/test/countries`,{method:'OPTIONS',headers:{Origin:'http://localhost:5173','Access-Control-Request-Method':'GET'}});
    assert.equal(options.status,204);
    assert.equal(options.headers.get('access-control-allow-origin'),'http://localhost:5173');
    const rejected=await fetch(`${base}/api/health`,{headers:{Origin:'https://origen-ajeno.example'}});
    assert.equal(rejected.status,403);
    assert.deepEqual(await rejected.json(),{error:'Origen no autorizado.'});
    const bad=await fetch(`${base}/api/test/countries`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{invalid'});
    assert.equal(bad.status,400);
    const large=await fetch(`${base}/api/test/countries`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:'a'.repeat(102_401)})});
    assert.equal(large.status,413);
  } finally {await new Promise(resolve=>server.close(resolve));}
});
