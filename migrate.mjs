// Offline migration. Intentionally never reads DATABASE_URL, DB_PATH or an active service.
import { existsSync } from 'node:fs'
import { readSnapshot, writeSnapshot } from './server/snapshots.mjs'
import { compareCopies, failSafely, inspect, prepareCopy, requireMatch } from './server/reconcile.mjs'
process.umask(0o077)
const args=process.argv.slice(2)
const op=args[0]?.startsWith('--') ? args.shift() : 'legacy'
const [src,dest]=args
try {
  requireMatch(['--probe','--dry-run','--apply','--verify','legacy'].includes(op) &&
    args.length=== (['--probe','--dry-run'].includes(op)?1:2), '参数：--probe 源、--dry-run 源、--apply 源 新库、--verify 源 目标')
  const result=readSnapshot(src)
  if(!result.copy){
    console.log(JSON.stringify(result,null,2))
    if(op!=='--probe') process.exitCode=1
  } else if(op==='--probe'){
    console.log(JSON.stringify({format:result.format, ...inspect(result.copy)},null,2))
  } else {
    const {copy,report}=prepareCopy(result.copy)
    let status='dry-run'
    if (op==='--verify' || (op==='--apply' && existsSync(dest))){
      const actual=readSnapshot(dest)
      requireMatch(actual.format==='sqlite','目标不是独立 SQLite 快照')
      compareCopies(copy,actual.copy)
      status=op==='--verify'?'verified':'unchanged'
    } else if(op!=='--dry-run'){
      writeSnapshot(dest,copy)
      status='imported'
    }
    if(op==='legacy') console.log('已清会话及逐项对账，学生数',report.accounts.length-1)
    else console.log(JSON.stringify({format:result.format,status,...report},null,2))
  }
}catch(e){failSafely(e)}
