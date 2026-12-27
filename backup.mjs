import { backupFile, readSnapshot, writeSnapshot } from './server/snapshots.mjs'
import { failSafely, inspect, requireMatch } from './server/reconcile.mjs'
process.umask(0o077)
const [op,src,dest]=process.argv.slice(2)
try {
  requireMatch(src && dest && ['backup','restore'].includes(op),'格式：backup 或 restore 源 新目标')
  if(op==='backup') backupFile(src,dest)
  else {
    const {format,copy}=readSnapshot(src)
    requireMatch(format==='sqlite','恢复只接受独立 SQLite 快照')
    inspect(copy)
    copy.state.sessions={}
    writeSnapshot(dest,copy)
  }
  console.log(op,'已校验')
} catch(e){failSafely(e)}
