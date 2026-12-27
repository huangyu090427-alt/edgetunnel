// Local maintenance only. No DB connection or environment lookup on module import.
import { DatabaseSync } from 'node:sqlite'
import { closeSync, copyFileSync, existsSync, linkSync, mkdtempSync, openSync, readFileSync, readSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { compareCopies, hash, historyFields, historyRows, inspect, jsonGaps, requireMatch, Conflict } from './reconcile.mjs'

const standalone = path => !['-wal','-shm','-journal'].some(s=>existsSync(path+s))
const tables = {
  journal: 'at INTEGER, uid INTEGER, action TEXT, delta INTEGER, balance INTEGER',
  archive: 'at INTEGER, kind TEXT, uid INTEGER, body TEXT',
  receipts: 'ref TEXT PRIMARY KEY, at INTEGER, digest TEXT, reply TEXT'
}
function readDB(db) {
  requireMatch(db.prepare('PRAGMA integrity_check').get().integrity_check==='ok','SQLite 完整性检查失败')
  const names = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(r=>r.name)
  requireMatch(names.includes('state') && names.every(k=>k==='state'||Object.hasOwn(tables,k)), '未知数据表，需先补充映射')
  const rows=db.prepare('SELECT * FROM state LIMIT 2').all()
  requireMatch(rows.length===1 && rows[0].id===1 && Object.keys(rows[0]).length===2, 'state 主记录冲突或缺失')
  const state = JSON.parse(rows[0].body)
  const result = {state}
  for(const k of Object.keys(tables)){
    if (!names.includes(k)) {
      requireMatch((state.schema??0)<6,'schema 6 缺少 '+k+' 表')
      result[k]=[]
    } else result[k]=db.prepare('SELECT * FROM '+k).all()
  }
  return result
}

export function readSnapshot(path) {
  requireMatch(typeof path==='string' && path.length>0, '请指定独立快照')
  const header=Buffer.alloc(16)
  const fd=openSync(path,'r')
  try {readSync(fd,header,0,header.length,0)} finally {closeSync(fd)}
  if (header.toString()==='SQLite format 3\0'){
    // Opening a WAL-mode DB read-only can create SHM files. Only open a disposable copy.
    requireMatch(standalone(path),'存在 SQLite 日志，请先生成独立快照')
    const dir=mkdtempSync(join(tmpdir(),'shitu-read-'))
    try {
      const local=join(dir,'source.sqlite')
      copyFileSync(path,local)
      const db=new DatabaseSync(local,{readOnly:true})
      try {return {format:'sqlite',copy:readDB(db)}} finally {db.close()}
    } finally {rmSync(dir,{recursive:true,force:true})}
  }
  let payload
  try {payload=JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''))}
  catch {throw new Conflict('无法识别的文件，需提供独立 SQLite 快照或 JSON 结构')}
  if(typeof payload?.body!=='string'||typeof payload?.digest!=='string')return jsonGaps(payload)
  requireMatch(hash(payload.body)===payload.digest,'导出包 SHA-256 不匹配')
  const copy=JSON.parse(payload.body)
  requireMatch(copy?.state?.schema===6,'仅支持 schema 6 PostgreSQL 导出包')
  requireMatch(Object.keys(copy).every(k=>k==='state'||Object.hasOwn(tables,k)),'导出包有未映射的附加数据')
  return {format:'postgres-export',copy}
}

// A private staging directory and exclusive link avoid an empty/partial target or TOCTOU overwrite.
function publish(dest,build) {
  requireMatch(dest && !existsSync(dest) && standalone(dest),'目标已存在或有残留日志')
  const dir=mkdtempSync(join(dirname(dest),'.shitu-stage-'))
  try {
    const tmp=join(dir,'import.sqlite')
    build(tmp)
    requireMatch(standalone(tmp) && standalone(dest),'临时库或目标有日志，未发布')
    linkSync(tmp,dest)
  } finally {rmSync(dir,{recursive:true,force:true})}
}
export function writeSnapshot(dest,copy) {
  publish(dest,tmp=>{
    const db = new DatabaseSync(tmp)
    try{
      db.exec('PRAGMA synchronous=FULL; BEGIN IMMEDIATE; CREATE TABLE state(id INTEGER PRIMARY KEY, body TEXT)')
      db.prepare('INSERT INTO state VALUES(1,?)').run(JSON.stringify(copy.state))
      for(const [k,def] of Object.entries(tables)){
        db.exec('CREATE TABLE '+k+'('+def+')')
        const cols=historyFields[k]
        const add=db.prepare('INSERT INTO '+k+' VALUES('+cols.map(()=>'?').join()+')')
        for(const row of historyRows(copy,k))add.run(...cols.map(key=>row[key]))
      }
      compareCopies(copy,readDB(db))
      db.exec('COMMIT')
    } finally {db.close()}
    compareCopies(copy,readSnapshot(tmp).copy)
  })
}

export function backupFile(src,dest){
  requireMatch(existsSync(src),'找不到源文件')
  publish(dest,tmp=>{
    const db=new DatabaseSync(src,{readOnly:true})
    try {db.prepare('VACUUM INTO ?').run(tmp)} finally {db.close()}
    const {copy}=readSnapshot(tmp)
    inspect(copy)
  })
}
