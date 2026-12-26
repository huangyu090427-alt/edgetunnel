// Local PostgreSQL only. Use a new, disposable schema for every run.
import assert from 'node:assert/strict'
import {postgres} from './server/postgres.mjs'
import {day} from './server/legacy.mjs'
import {randomUUID} from 'node:crypto'
assert.equal(process.env.NODE_ENV,'test')
assert.ok(process.env.SHITU_TEST_SOCKET)
const env={...process.env,SHITU_SCHEMA:'shitu_test_'+randomUUID().replaceAll('-','').slice(0,16)}
const a=postgres(env),b=postgres(env)
const fixture={schema:6,sessions:{},users:{0:{n:0,p:{side:[{cash:30},{cash:30}]}}},r:{players:{$0:{coins:30}},lots:{},policy:{}},exchange:[{id:11}]}
try{
 await a.initialize({state:fixture})
 await assert.rejects(b.initialize())
 const spend=db=>db.run(async(s,tx)=>{
   if(!s.exchange.length)return {out:false}
   s.exchange.pop()
   for(const wallet of s.users[0].p.side)wallet.cash-=10
   tx.journal(Date.now(),0,'buy',-10,20)
   return {out:true,state:s}
 },true)
 assert.deepEqual((await Promise.all([spend(a),spend(b)])).sort(),[false,true])
 await assert.rejects(a.run(async(s,tx)=>{
   tx.record('dup',1,'a','a')
   tx.record('dup',1,'b','b')
   s.exchange.push({id:12})
   tx.journal(Date.now(),0,'bad',3,23)
   return {state:s}
 }),e=>e.code==='23505')
 const q=await b.exportCopy()
 assert.equal(q.journal.length,1)
 assert.equal(q.receipts.length,0)
 assert.equal(q.state.r.players.$0.coins,20)
 assert.equal(q.state.exchange.length,0)
 assert.deepEqual((await a.exportCopy(day())).state,q.state)
 console.log('PASS two connections, one sale, rollback, snapshot, duplicate schema refusal')
} finally {await a.close();await b.close()}
