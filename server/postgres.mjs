import pg from 'pg'
import { compareCopies } from './reconcile.mjs'
import { groups,split,joinState } from './parts.mjs'
import { day } from './legacy.mjs'

export function postgres(env=process.env){
  if(!env.DATABASE_URL)throw Error('缺少 DATABASE_URL')
  const url=new URL(env.DATABASE_URL)
  if(!['postgres:','postgresql:'].includes(url.protocol))throw Error('数据库地址格式错误')
  const socket=env.SHITU_TEST_SOCKET
  if(socket && (env.NODE_ENV!=='test'||url.hostname!=='localhost'))throw Error('仅允许本地测试套接字')
  const schema=env.SHITU_SCHEMA||'shitu_b2'
  if(!/^shitu_[a-z0-9_]{1,36}$/.test(schema))throw Error('私有 schema 名称无效')
  const pool=new pg.Pool({
    host:socket||url.hostname.replace(/^\[|\]$/g,''), port:Number(url.port||5432),
    user:decodeURIComponent(url.username),password:decodeURIComponent(url.password),
    database:decodeURIComponent(url.pathname.slice(1)),
    ssl:socket?false:{rejectUnauthorized:true,...(env.PG_CA_PEM?{ca:env.PG_CA_PEM.replaceAll('\\n','\n')}:{})},
    max:2,connectionTimeoutMillis:10000,idleTimeoutMillis:30000,query_timeout:25000
  })
  pool.on('error',()=>console.error('数据库连接已断开'))
  let cache
  async function transaction(fn){
    const c=await pool.connect()
    let broken=false
    try{
      await c.query("BEGIN; SET LOCAL search_path TO "+schema+",pg_catalog; SET LOCAL lock_timeout='10s'; SET LOCAL statement_timeout='20s'")
      const result=await fn(c)
      await c.query('COMMIT')
      return result
    }catch(e){
      cache=null
      try{await c.query('ROLLBACK')}catch{broken=true}
      throw e
    }finally{c.release(broken)}
  }
  const ddl=`
    CREATE SCHEMA ${schema};
    REVOKE ALL ON SCHEMA ${schema} FROM PUBLIC;
    CREATE TABLE control(id integer PRIMARY KEY CHECK(id=1), revision bigint NOT NULL, meta text);
    INSERT INTO control VALUES(1,0,NULL);
    ${groups.map(g=>'CREATE TABLE '+g+'(id text PRIMARY KEY, body '+(g==='wallets'?'bigint NOT NULL CHECK(body>=0)':'text NOT NULL')+');').join('\n')}
    CREATE TABLE receipts(ref text PRIMARY KEY, at bigint NOT NULL,digest text,reply text);
    CREATE TABLE journal(at bigint,uid integer,action text,delta bigint,balance bigint);
    CREATE TABLE archive(at bigint,kind text,uid integer,body text);
    CREATE TABLE snapshots(d date PRIMARY KEY, body text NOT NULL);
    REVOKE ALL ON ALL TABLES IN SCHEMA ${schema} FROM PUBLIC;
    CREATE INDEX ON receipts(at); CREATE INDEX ON journal(at); CREATE INDEX ON archive(at);`
  const readAll=groups.map(g=>"SELECT '"+g+"' AS kind,id,body::text AS body FROM "+g).join(' UNION ALL ')
  async function current(c,force=false){
    const row=(await c.query('SELECT revision,meta FROM control WHERE id=1 FOR UPDATE')).rows[0]
    if(!row)throw Error('班级控制行缺失')
    if(!force && cache?.revision===row.revision)return cache
    const rows=new Map((await c.query(readAll)).rows.map(r=>[r.kind+':'+r.id,r.body]))
    if(!row.meta && (rows.size||row.revision!=='0'))throw Error('数据库状态异常')
    return {...row,rows}
  }
  async function persist(c,old,state){
    const data=split(state),ops=[],args=[]
    function arg(value){args.push(value);return '$'+args.length}
    for(const g of groups){
      const changed=[],removed=[]
      for(const [k,v] of data.rows)if(k.startsWith(g+':')&&old.rows.get(k)!==v)
        changed.push({id:k.slice(g.length+1),body:v})
      for(const k of old.rows.keys())if(k.startsWith(g+':')&&!data.rows.has(k))removed.push(k.slice(g.length+1))
      if(removed.length)ops.push('del_'+g+' AS (DELETE FROM '+g+' WHERE id=ANY('+arg(removed)+'::text[]))')
      if(changed.length)ops.push('put_'+g+' AS (INSERT INTO '+g+' SELECT id,body'+(g==='wallets'?'::bigint':'')+
        ' FROM json_to_recordset('+arg(JSON.stringify(changed))+'::json) AS x(id text,body text) ON CONFLICT(id) DO UPDATE SET body=excluded.body)')
    }
    if(!ops.length&&data.meta===old.meta)return old
    const sql=(ops.length?'WITH '+ops.join(',')+' ':'')+'UPDATE control SET revision=revision+1, meta='+arg(data.meta)+' WHERE id=1 RETURNING revision'
    const revision=(await c.query(sql,args)).rows[0].revision
    return {...data,revision}
  }
  async function logs(c,records){
    const types={receipts:'ref text,at bigint,digest text,reply text',journal:'at bigint,uid integer,action text,delta bigint,balance bigint',archive:'at bigint,kind text,uid integer,body text'}
    for(const [table,cols] of Object.entries(types)){
      const rows=records[table]||[]
      for(let i=0;i<rows.length;i+=500)
        await c.query('INSERT INTO '+table+' SELECT * FROM json_to_recordset($1::json) AS r('+cols+')',[JSON.stringify(rows.slice(i,i+500))])
    }
  }
  async function readTables(c,record) {
    if(!record.meta)throw Error('尚无班级状态')
    const result={state:joinState(record.meta,record.rows)}
    for(const t of ['journal','receipts','archive'])result[t]=(await c.query('SELECT * FROM '+t)).rows
    return result
  }
  // The import and full readback share the same transaction. A failed comparison rolls back DDL too.
  async function initialize(copy){
    await transaction(async c=>{
      await c.query(ddl)
      if(copy){
        const state={...copy.state,sessions:{}}
        await persist(c,await current(c,true),state)
        await logs(c,copy)
        const readBack=await readTables(c,await current(c,true))
        compareCopies({...copy,state},readBack)
      }
    })
    cache=null
  }
  function verify(copy){
    return transaction(async c=>compareCopies(copy,await readTables(c,await current(c,true))))
  }
  async function run(fn,tick){
    const result=await transaction(async c=>{
      const old=await current(c)
      const s=old.meta?joinState(old.meta,old.rows):null
      const records={receipts:[],journal:[],archive:[]}
      const tx={
        receipt:async ref=>(await c.query('SELECT digest,reply FROM receipts WHERE ref=$1',[ref])).rows[0],
        record:(ref,at,digest,reply)=>records.receipts.push({ref,at,digest,reply}),
        journal:(at,uid,action,delta,balance)=>records.journal.push({at,uid,action,delta,balance}),
        archive:(at,kind,uid,body)=>records.archive.push({at,kind,uid,body}),
        storage:async()=>(await c.query('SELECT count(*)::int AS copies,coalesce(sum(octet_length(body)),0)::float8 AS bytes FROM snapshots')).rows[0]
      }
      const {out,state}=await fn(s,tx)
      if(!state)return {out,next:old}
      await logs(c,records)
      const next=await persist(c,old,state)
      if(tick){
        const d=day()
        if(!(await c.query('SELECT 1 FROM snapshots WHERE d=$1',[d])).rowCount){
          // Retain recent request IDs from the same instant, never login sessions.
          const state={...joinState(next.meta,next.rows),sessions:{}}
          const receipts=(await c.query('SELECT * FROM receipts WHERE at>=$1',[Date.now()-2*86400000])).rows
          await c.query('INSERT INTO snapshots VALUES($1,$2)',[d,JSON.stringify({version:2,state,receipts})])
          await c.query('DELETE FROM snapshots WHERE d NOT IN (SELECT d FROM snapshots ORDER BY d DESC LIMIT 14)')
          for(const table of ['archive','journal'])await c.query('DELETE FROM '+table+' WHERE at<$1',[Date.now()-90*86400000])
        }
        await c.query('DELETE FROM receipts WHERE at<$1',[Date.now()-2*86400000])
      }
      return {out,next}
    })
    cache=result.next
    return result.out
  }
  const exportCopy=d=>transaction(async c=>{
    const a=await current(c,true)
    if(d){
      const row=(await c.query('SELECT body FROM snapshots WHERE d=$1',[d])).rows[0]
      if(!row)throw Error('找不到快照')
      const record=JSON.parse(row.body)
      if(record.version===2 && record.state && Array.isArray(record.receipts))
        return {state:record.state,receipts:record.receipts}
      return {state:record}
    }
    const copy=await readTables(c,a)
    copy.state.sessions={}
    return copy
  })
  const ready=()=>transaction(async c=>{
    const state=await current(c,true)
    if(state.meta) joinState(state.meta,state.rows)
  })
  return {initialize,run,exportCopy,verify,ready,close:()=>pool.end()}
}
