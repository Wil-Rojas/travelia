import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../src/app.js';

test('OpenAPI/Swagger se sirven sin BD ni claves, describen controles de propietario y no publican rutas académicas',async()=>{
 const app=createApp();
 const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
 const url=`http://127.0.0.1:${server.address().port}`;
 try{
  const response=await fetch(`${url}/api/openapi.json`);
  assert.equal(response.status,200);
  const document=await response.json();
  assert.equal(document.openapi,'3.1.0');
  for(const [path,method] of [['/api/auth/login','post'],['/api/destinations','get'],
    ['/api/tourism/osm-references/{id}','post'],['/api/favorites','post'],
    ['/api/trips/{id}/pdf','get'],['/api/admin/stats','get']])
    assert.ok(document.paths[path]?.[method]?.responses,`${method.toUpperCase()} ${path}`);
  assert.deepEqual(document.paths['/api/trips/{id}/pdf'].get.security,[{bearerAuth:[]}]);
  assert.deepEqual(document.paths['/api/admin/stats'].get.security,[{adminBearer:[]}]);
  assert.equal(document.components.securitySchemes.adminBearer.bearerFormat,undefined);
  assert.match(document.components.securitySchemes.adminBearer.description,/OPACO/);
  assert.ok(document.paths['/api/admin/notices/{id}'].put.requestBody);
  assert.ok(document.paths['/api/admin/catalog/{type}/{id}/active'].patch.requestBody);
  assert.ok(document.paths['/api/recommendations'].get);
  assert.ok(!Object.keys(document.paths).some(path=>path.includes('/api/test/')));
  assert.ok(!/GEONAMES_USERNAME|OPENROUTESERVICE_API_KEY|JWT_SECRET|DB_PASSWORD/i.test(JSON.stringify(document)));
  const html=await fetch(`${url}/api/docs/`);
  assert.equal(html.status,200);assert.match(await html.text(),/swagger-ui/i);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
