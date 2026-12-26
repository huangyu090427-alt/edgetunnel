// Run against a verified offline snapshot. Never modify the source.
import { DatabaseSync } from 'node:sqlite'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { upgrade } from './server/upgrade.mjs'
import { ensurePlayer } from './server/core.mjs'
const [, , source, dest] = process.argv
if (!source || !dest || !existsSync(source) || existsSync(dest)) throw Error('需要源快照和全新输出文件')
process.umask(0o077)
const read = (db) => JSON.parse(db.prepare('SELECT body FROM state WHERE id=1').get().body)
function ownership(s) {
  const normalize = (k) => k?.replace(/^E·/, 'D·').replace(/^SR·/, 'SSS·')
  return Object.values(s.users).map((u) => {
    const q = s.r.players['$' + u.n] || {}
    const fragments = {}
    for (const [k, n] of Object.entries(q.fragments || {})) {
      const slot = normalize(k)
      fragments[slot] = (fragments[slot] || 0) + n
    }
    return {
      n: u.n,
      look: u.look,
      layered: u.layered,
      studio: u.studio,
      outfits5: u.outfits5,
      companion: q.ex?.pet,
      silk: q.ex?.dye,
      forge: q.forge,
      skin: u.skin?.map(normalize),
      gear: q.gear?.map(normalize) || [],
      bag: q.bag?.map(normalize) || [],
      sealed: normalize(q.sealed),
      fragments,
      heroes: q.ex?.heroes,
      decor: q.ex?.decor,
      materials: q.ex?.materials,
      dust: q.dust,
      tickets: q.tickets,
      low: q.streakLow,
    }
  })
}
function snapshot(s) {
  return Object.values(s.users).map(({ n, p, code, real, party, choice, ballot }) => {
    assert.equal(p.side[0].cash, p.side[1].cash)
    assert.equal(s.users[n].n, n)
    return {
      n,
      code,
      real,
      side: p.side,
      wrong: p.wrong,
      points: p.points,
      party,
      choice,
      ballot,
      best: p.best,
    }
  })
}
const sourceDb = new DatabaseSync(source, { readOnly: true })
const orig = read(sourceDb)
sourceDb.close()
assert(orig.r?.players && orig.users && (!orig.schema || orig.schema <= 6), '仅支持史途 Alpha SQLite')
const before = snapshot(orig)
execFileSync(process.execPath, ['backup.mjs', 'restore', source, dest])
const db = new DatabaseSync(dest)
try {
  db.exec('BEGIN IMMEDIATE')
  const s = read(db)
  upgrade(s)
  for (const u of Object.values(s.users)) ensurePlayer(s.r, String(u.n)).coins = u.p.side[0].cash
  db.prepare('UPDATE state SET body=? WHERE id=1').run(JSON.stringify(s))
  const after = read(db)
  assert.deepEqual(snapshot(after), before)
  assert.deepEqual(ownership(after), ownership(orig))
  assert.equal(after.r.miss, orig.r.miss)
  for (const k of ['reservations', 'seats', 'sales', 'books', 'deals', 'minutes', 'live'])
    assert.deepEqual(after[k], orig[k])
  for (const [id, q] of Object.entries(orig.r.players)) {
    const v = after.r.players[id]
    for (const k of ['tickets', 'dust', 'streakLow', 'spent', 'forge', 'awards'])
      assert.deepEqual(v[k], q[k])
    for (const k of [
      'petBook',
      'heroes',
      'hero',
      'materials',
      'styles',
      'wardrobes',
      'bag',
      'curio',
      'land',
      'season',
      'claims',
      'term',
      'rating',
    ])
      if (q.ex?.[k] !== undefined) assert.deepEqual(v.ex[k], q.ex[k])
  }
  for (const p of Object.values(after.r.players))
    assert.ok(
      ![...p.bag, ...p.gear, p.sealed, ...Object.keys(p.fragments || {})].some((k) =>
        /^(E|SR)·/.test(k),
      ),
    )
  for (const k of ['party', 'roles', 'jobs', 'pm', 'gifts', 'notes']) assert.deepEqual(after[k], orig[k])
  assert.deepEqual(after.sessions, {})
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
  db.exec('COMMIT')
  console.log('对账通过，账号编号不变，学生数', before.length - 1, '，旧会话已失效。')
} finally {
  db.close()
}
