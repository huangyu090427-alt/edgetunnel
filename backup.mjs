import { DatabaseSync } from 'node:sqlite'
import { existsSync, copyFileSync, constants } from 'node:fs'
process.umask(0o077)
const [mode, source, dest] = process.argv.slice(2)
if (!['backup', 'restore'].includes(mode) || !source || !dest || !existsSync(source) || existsSync(dest))
  throw Error('需指定现有源库及不存在的目标路径')
const check = (file) => {
  const db = new DatabaseSync(file, { readOnly: true })
  try {
    if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') throw Error('数据库损坏')
    const s = JSON.parse(db.prepare('SELECT body FROM state WHERE id=1').get().body)
    for (const x of Object.values(s.users))
      if (x.p.side[0].cash !== x.p.side[1].cash) throw Error('钱包不一致')
    return Object.keys(s.users).length - 1
  } finally {
    db.close()
  }
}
check(source)
if (mode === 'backup') {
  const db = new DatabaseSync(source)
  try {
    db.prepare('VACUUM INTO ?').run(dest)
  } finally {
    db.close()
  }
} else {
  if (existsSync(source + '-wal') || existsSync(dest + '-wal') || existsSync(dest + '-shm'))
    throw Error('请使用独立快照和全新路径')
  copyFileSync(source, dest, constants.COPYFILE_EXCL)
  const db = new DatabaseSync(dest)
  db.exec("UPDATE state SET body=json_set(body,'$.sessions',json('{}'));DELETE FROM receipts;")
  db.close()
}
console.log('校验成功，学生账号数', check(dest))
