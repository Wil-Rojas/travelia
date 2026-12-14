import test from 'node:test';
import assert from 'node:assert/strict';
import {osmKey} from '../src/modules/tourism/osmReference.prisma.js';

test('referencias OSM separan tipo de ID grande y rechazan IDs ambiguos o fuera de rango',()=>{
 assert.deepEqual(osmKey('way/123456789'),{type:'way',id:123456789n});
 assert.deepEqual(osmKey('relation/9223372036854775808'),{type:'relation',id:9223372036854775808n});
 for(const value of ['way/0','node/-1','way/01','poi/123','node/18446744073709551616','way/abc','node/1/2',null])
   assert.equal(osmKey(value),null);
});
