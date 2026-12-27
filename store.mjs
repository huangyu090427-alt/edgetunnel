import { postgres } from './server/postgres.mjs'
import { writeFileSync } from 'node:fs'
import { readSnapshot } from './server/snapshots.mjs'
import { hash, failSafely, prepareCopy, requireMatch, inspect } from './server/reconcile.mjs'

const [op,path,date]=process.argv.slice(2)
process.umask(0o077)
let db
try {
  if(['restore','import-sqlite','verify'].includes(op)){
    const snap=readSnapshot(path)
    requireMatch(snap.copy && (op==='verify'||snap.format===(op==='restore'?'postgres-export':'sqlite')),
      '源类型不匹配，请先用 node migrate.mjs --probe 检查')
    const {copy,report}=prepareCopy(snap.copy)
    db=postgres()
    let status='verified'
    if(op!=='verify'){
      try{
        await db.initialize(copy)
        status='imported'
      }catch(e){
        if(e.code!=='42P06')throw e
        // An import may be retried after a lost acknowledgment. No write to an existing schema.
        status='unchanged'
      }
    }
    await db.verify(copy)
    console.log(JSON.stringify({op,status,students:report.accounts.length-1,money:report.money,logs:report.logs}))
  } else if(['init','check','export'].includes(op)){
    db=postgres()
    if(op==='init')await db.initialize()
    else if(op==='check')await db.ready()
    else {
      requireMatch(path && (!date||/^\d{4}-\d{2}-\d{2}$/.test(date)), '导出需新文件名，日期格式 YYYY-MM-DD')
      const copy=await db.exportCopy(date)
      inspect(copy)
      const body=JSON.stringify(copy)
      writeFileSync(path,JSON.stringify({body,digest:hash(body)}),{flag:'wx',mode:0o600})
    }
    console.log(op,'OK')
  }else throw Error('使用 init、check、export 文件 [日期]、restore 文件、import-sqlite 快照 或 verify 快照')
}catch(e){
  failSafely(e)
}finally{await db?.close()}
