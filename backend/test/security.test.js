import test from 'node:test';
import assert from 'node:assert/strict';
import {newResetToken,resetHash,validResetToken,RESET_TTL} from '../src/passwordReset.js';
import {rateLimit} from '../src/rateLimit.js';

test('tokens aleatorios: 256 bits, hash distinto, TTL de 30 minutos',()=>{
 const a=newResetToken(),b=newResetToken();
 assert.ok(validResetToken(a.token));assert.notEqual(a.token,b.token);
 assert.notEqual(a.hash,a.token);assert.equal(a.hash,resetHash(a.token));
 assert.ok(Math.abs(a.expiresAt-Date.now()-RESET_TTL)<1000);
 assert.equal(validResetToken('abc'),false);
});

test('límite por IP responde 429 con Retry-After',()=>{
 const limiter=rateLimit({limit:1});let next=0,status;
 const res={set(key,value){assert.equal(key,'Retry-After');assert.ok(Number(value)>0);},status(value){status=value;return this;},json(body){assert.ok(body.error);}};
 limiter({ip:'local'},res,()=>next++);limiter({ip:'local'},res,()=>next++);
 assert.equal(next,1);assert.equal(status,429);
 limiter({ip:'otra'},res,()=>next++);assert.equal(next,2);
});
