import test from 'node:test';
import assert from 'node:assert/strict';
import {prisma,closePrisma} from '../src/config/prisma.js';
import * as service from '../src/modules/attractions/attractions.prisma.service.js';

test('servicio Prisma: consultas y validación sin conectar a MySQL',async t=>{
  const backups=[];
  function replace(object,key,fn) {
    backups.push([object,key,object[key]]);
    object[key]=fn;
  }
  try {
     replace(prisma.attraction,'findMany',async args=>[{id:42,...args.where,city:{id:2,active:true,country:{active:true}},category:{id:3,active:true}}]);
     replace(prisma.attraction,'findUnique',async args=>args.where.id===42?{id:42,active:true,city:{id:2,active:true,country:{active:true}},category:{id:3,active:true}}:null);
    replace(prisma.attraction,'create',async args=>({id:43,...args.data}));
    replace(prisma.attraction,'update',async args=>({id:args.where.id,...args.data}));
    replace(prisma.city,'findFirst',async args=>args.where.id===2?{id:2,active:true}:null);
    replace(prisma.category,'findFirst',async args=>args.where.id===3?{id:3,active:true}:null);
    await t.test('filtros y relaciones en findMany/findUnique',async()=>{
      const rows=await service.getAll({nombre:'Qenqo',id_ciudad:'2',id_categoria:'3'});
       assert.deepEqual(rows[0].city,{id:2,active:true,country:{active:true}});
      assert.equal(rows[0].cityId,2);
      assert.equal((await service.getById(42)).id,42);
      await assert.rejects(()=>service.getById(999),{status:404});
    });
    await t.test('creación, actualización y desactivación lógica',async()=>{
      assert.deepEqual(await service.create({cityId:2,categoryId:3,name:'Qenqo',description:'Atractivo turístico',location:'Cusco, Perú'}),{id:43,cityId:2,categoryId:3,name:'Qenqo',description:'Atractivo turístico',location:'Cusco, Perú'});
      assert.deepEqual(await service.update(42,{descripcion:'Actualizado'}),{id:42,description:'Actualizado'});
      assert.deepEqual(await service.remove(42),{id:42,active:false});
    });
    await t.test('referencias y campos inválidos se rechazan antes de escribir',async()=>{
      await assert.rejects(()=>service.create({cityId:8,categoryId:3,name:'Prueba'}),{status:400});
      await assert.rejects(()=>service.create({cityId:2,categoryId:9,name:'Prueba'}),{status:400});
      await assert.rejects(()=>service.create({cityId:'2',categoryId:3,name:'Prueba'}),{status:400});
      await assert.rejects(()=>service.create({cityId:2,categoryId:3,name:' '}),{status:400});
      await assert.rejects(()=>service.create({cityId:2,categoryId:3,name:'Prueba',active:true}),{status:400});
      await assert.rejects(()=>service.getAll({cityId:'abc'}),{status:400});
    });
  } finally {
    for(const [object,key,original] of backups.reverse())object[key]=original;
    await closePrisma();
  }
});
