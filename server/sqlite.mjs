import { execFileSync } from 'node:child_process'
import { DatabaseSync } from 'node:sqlite'
import {join,resolve} from 'node:path'
import {mkdirSync,statSync,existsSync,readdirSync,unlinkSync,renameSync} from 'node:fs'
import {randomUUID as uid} from 'node:crypto'
import {check,day} from './legacy.mjs'
import {supportedVersion} from './upgrade.mjs'
const env=process.env
const snapshotDir = env.DB_PATH ? resolve(env.DB_PATH) + '.backups' : 'data'
mkdirSync(snapshotDir, { recursive: true })
const filePath = env.DB_PATH || 'data/class.sqlite'
if (existsSync(filePath) && statSync(filePath).size > 0) {
  // Check an existing database before opening a writer. Unknown products must never receive Alpha tables.
  const probe = new DatabaseSync(filePath, { readOnly: true })
  try {
    const hasState = probe
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='state'")
      .get()
    check(hasState, '数据库来源不明，已停止启动')
    const row = probe.prepare('SELECT body FROM state WHERE id=1').get()
    if (row) {
      const old = JSON.parse(row.body)
      check(
        old.users?.[0] && old.r?.players && old.r?.policy && supportedVersion(old.schema),
        '无法识别班级格式，已停止启动',
      )
      if (old.schema !== 6) {
        const backup = join(snapshotDir, 'pre-beta1-' + Date.now() + '.sqlite')
        execFileSync(process.execPath, ['backup.mjs', 'backup', filePath, backup])
      }
    }
  } finally {
    probe.close()
  }
}
const db = new DatabaseSync(filePath)
db.exec(
  'PRAGMA busy_timeout=8000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY, body TEXT); CREATE TABLE IF NOT EXISTS journal(at INTEGER,uid INTEGER,action TEXT,delta INTEGER,balance INTEGER);',
)
db.exec(
  'CREATE TABLE IF NOT EXISTS archive(at INTEGER,kind TEXT,uid INTEGER,body TEXT); CREATE INDEX IF NOT EXISTS archive_at ON archive(at); CREATE INDEX IF NOT EXISTS journal_at ON journal(at)',
)

db.exec('CREATE TABLE IF NOT EXISTS receipts(ref TEXT PRIMARY KEY, at INTEGER, digest TEXT,reply TEXT)')
const backups = () =>
  readdirSync(snapshotDir)
    .filter((x) => /^daily-[0-9-]+\.sqlite$/.test(x))
    .map((x) => join(snapshotDir, x))

const tx={
  receipt:ref=>db.prepare('SELECT digest,reply FROM receipts WHERE ref=?').get(ref),
  record:(...args)=>db.prepare('INSERT INTO receipts VALUES(?,?,?,?)').run(...args),
  journal:(...args)=>db.prepare('INSERT INTO journal VALUES(?,?,?,?,?)').run(...args),
  archive:(...args)=>db.prepare('INSERT INTO archive VALUES(?,?,?,?)').run(...args),
  storage(){
    const files=backups()
    return {copies:files.length,bytes:files.reduce((v,k)=>v+statSync(k).size,0)}
  }
}
const read=()=>db.prepare('SELECT body FROM state WHERE id=1').get()?.body
export async function run(fn,tick){
  db.exec('BEGIN IMMEDIATE')
  let out
  try{
    const raw=read()
    const result=await fn(raw?JSON.parse(raw):null,tx)
    out=result.out
    if(result.state){
      const body=JSON.stringify(result.state)
      if(body!==raw)db.prepare('INSERT OR REPLACE INTO state VALUES(1,?)').run(body)
    }
    db.exec('COMMIT')
  }catch(e){
    db.exec('ROLLBACK')
    throw e
  }
  if(tick)daily()
  return out
}
function daily(){
      db.prepare('DELETE FROM receipts WHERE at<?').run(Date.now() - 86400000 * 2)
      const path = join(snapshotDir, 'daily-' + day() + '.sqlite')
      if (!existsSync(path)) {
        const temp = join(snapshotDir, '.checking-' + uid() + '.sqlite')
        try {
          db.prepare('VACUUM INTO ?').run(temp)
          const snap = new DatabaseSync(temp, { readOnly: true })
          try {
            check(snap.prepare('PRAGMA integrity_check').get().integrity_check === 'ok')
            const copy = JSON.parse(snap.prepare('SELECT body FROM state WHERE id=1').get().body)
            check(JSON.stringify(copy) === read())
            for (const u of Object.values(copy.users)) check(u.p.side[0].cash === u.p.side[1].cash)
          } finally {
            snap.close()
          }
          const trial = join(snapshotDir, '.restore-' + uid() + '.sqlite')
          try {
            execFileSync(process.execPath, ['backup.mjs', 'restore', temp, trial])
          } finally {
            if (existsSync(trial)) unlinkSync(trial)
          }
          renameSync(temp, path)
        } finally {
          for (const suffix of ['', '-wal', '-shm'])
            if (existsSync(temp + suffix)) unlinkSync(temp + suffix)
        }
        for (const old of backups().sort().slice(0, -14)) unlinkSync(old)
        for (const table of ['archive', 'journal'])
          db.prepare('DELETE FROM ' + table + ' WHERE at<?').run(Date.now() - 90 * 86400000)
      }
}
