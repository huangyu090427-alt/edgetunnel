import {postgres} from './server/postgres.mjs'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {split,joinState} from './server/parts.mjs'
import {deepStrictEqual} from 'node:assert/strict'
const [op,path,date]=process.argv.slice(2)
const db=postgres()
const hash=s=>createHash('sha256').update(s).digest('hex')
function sqlite(){
  if(existsSync(path+'-wal'))throw Error('请使用独立的 SQLite 快照')
  const src=new DatabaseSync(path,{readOnly:true})
  try{
    if(src.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('源库损坏')
    const state=JSON.parse(src.prepare('SELECT body FROM state WHERE id=1').get().body)
    return {state,...Object.fromEntries(['journal','archive','receipts'].map(k=>[k,src.prepare('SELECT * FROM '+k).all()]))}
  }finally{src.close()}
}
function read(){
  const {body,digest}=JSON.parse(readFileSync(path,'utf8'))
  if(hash(body)!==digest)throw Error('快照校验失败')
  return JSON.parse(body)
}
try{
  if(op==='init')await db.initialize()
  else if(op==='export'){
    const body=JSON.stringify(await db.exportCopy(date))
    writeFileSync(path,JSON.stringify({body,digest:hash(body)}),{flag:'wx',mode:0o600})
  }else if(['restore','import-sqlite'].includes(op)){
    const copy=op==='restore'?read():sqlite()
    copy.state.sessions={}
    const data=split(copy.state)
    deepStrictEqual(joinState(data.meta,data.rows),copy.state)
    await db.initialize(copy)
    const saved=await db.exportCopy()
    deepStrictEqual(saved.state,copy.state)
    for(const k of ['journal','receipts','archive'])if(saved[k].length!==(copy[k]?.length||0))throw Error('日志数量不符')
    console.log('已核对账号及存档，学生数',Object.keys(saved.state.users).length-1)
  }else if(op==='check')await db.ready()
  else throw Error('使用 init、check、export 文件 [日期]、restore 文件 或 import-sqlite 快照')
  console.log(op,'OK')
}catch(e){
  console.error('处理失败，请检查私有 schema、连接和源文件',e.code||'invalid')
  process.exitCode=1
}finally{await db.close()}
