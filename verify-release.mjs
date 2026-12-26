// Standalone deployment exercise. Run against an archive built by release.py.
import assert from 'node:assert/strict'
import { randomUUID, randomBytes, createHash } from 'node:crypto'
import { readdirSync, mkdtempSync, readFileSync, existsSync, rmSync } from 'node:fs'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createServer } from 'node:net'
import { setTimeout as pause } from 'node:timers/promises'
import { DatabaseSync } from 'node:sqlite'
const runtime = resolve(process.argv[2] || '../shared/Shitu-B2-01-server.zip')
const root = mkdtempSync(join(tmpdir(), 'shitu-release-'))
const stage = join(root, 'beta'),
  prev = join(root, 'alpha5'),
  db = join(root, 'class.sqlite')
const unpack = (src, cwd) => execFileSync('unzip', ['-q', src, '-d', cwd])
const invite = randomBytes(16).toString('hex'),
  secret = randomBytes(28).toString('hex'),
  code = 'STU-' + randomBytes(10).toString('hex')
let url
async function start(cwd, path, fn) {
  const finder = createServer()
  finder.listen(0, '127.0.0.1')
  await once(finder, 'listening')
  const port = finder.address().port
  await new Promise((done) => finder.close(done))
  url = 'http://127.0.0.1:' + port
  const worker = spawn(process.execPath, ['server.mjs'], {
    cwd,
    env: {
      PATH: process.env.PATH,
      HOST: '127.0.0.1',
      PORT: port,
      DB_PATH: path, DATABASE_URL:'', SHITU_STORAGE:'sqlite',
      CLASS_KEY: invite,
      TEACHER_PASSWORD: secret,
    },
    stdio: ['ignore', 'inherit', 'inherit'],
  })
  try {
    for (let j = 0; j < 100; j++) {
      assert.equal(worker.exitCode, null)
      let r = await fetch(url + '/hall.css').catch(() => null)
      if (r?.ok) {
        await r.arrayBuffer()
        return await fn()
      }
      await pause(70)
    }
    throw Error('Startup timeout')
  } finally {
    if (worker.exitCode == null) {
      const wait = once(worker, 'exit')
      worker.kill('SIGTERM')
      await wait
    }
  }
}
async function api(session, action, data = {}, ok = true) {
  const b = await (
    await fetch(url + '/api/shitu', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, data, session, requestId: randomUUID() }),
    })
  ).json()
  assert.equal(b.ok, ok, action + ' ' + b.error)
  return b
}
function state(file) {
  const connection = new DatabaseSync(file, { readOnly: true })
  try {
    assert.equal(connection.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
    return JSON.parse(connection.prepare('SELECT body FROM state WHERE id=1').get().body)
  } finally {
    connection.close()
  }
}
const key = (filename) => createHash('sha256').update(readFileSync(filename)).digest('hex')
const local = (...args) => execFileSync(process.execPath, args, { cwd: stage, stdio: 'inherit' })
const student = async () => {
  const { token } = await api('', 'login', { code, invite })
  await api(token, 'register', { name: '孤帆', real: '虚拟用户甲' })
  return token
}
try {
  unpack(runtime, stage)
  const files = readdirSync(stage, { recursive: true })
  assert(!files.some((f) => /\.sqlite|\.env|test\.|^data|\.git/.test(f)))
  const assets = readdirSync(join(stage, 'public'))
  let old, coins
  await start(stage, db, async () => {
    for (const name of assets) {
      const res = await fetch(url + '/' + name)
      assert.equal(res.status, 200, name)
      const file = readFileSync(join(stage, 'public', name))
      assert.deepEqual(Buffer.from(await res.arrayBuffer()), file, name)
      if (name.endsWith('.webp')) {
        const tag = res.headers.get('etag')
        assert(tag)
        assert.equal((await fetch(url + '/' + name, { headers: { 'If-None-Match': tag } })).status, 304)
      }
    }
    for (const k of ['/server.mjs', '/bank35.json', '/data/class.sqlite', '/rules40.mjs'])
      assert.equal((await fetch(url + k)).status, 404)
    old = await student()
    await api(old, 'communityAudit', {}, false)
    const { result } = await api(old, 'v4.me')
    assert.equal(result.personal, true)
    assert.equal(result.low, 0)
    assert(!JSON.stringify(result).includes('虚拟用户甲'))
    assert(!Object.hasOwn(result, 'miss'))
    coins = result.coins
    const { token } = await api('', 'login', { code: 'TEACHER-2026', password: secret })
    await api(token, 'communityAudit')
    console.log(
      'PASS unpacked independent startup',
      process.version,
      'assets',
      assets.length,
      'WebP cache and teacher/student permissions',
    )
  })
  const snapshot = db + '.snapshot'
  local('backup.mjs', 'backup', db, snapshot)
  local('backup.mjs', 'restore', snapshot, db + '.copy')
  await start(stage, db + '.copy', async () => {
    await api(old, 'v4.me', {}, false)
    const { token, num } = await api('', 'login', { code })
    assert.equal(num, 1)
    assert.equal((await api(token, 'v4.me')).result.coins, coins)
  })
  console.log('PASS fresh backup, restored wallet, old session rejected, student login recovered')
  if (process.argv[3]) {
    unpack(resolve(process.argv[3]), prev)
    const orig = join(root, 'alpha.sqlite'),
      snap = join(root, 'alpha.snapshot')
    let saved
    await start(prev, orig, async () => {
      const token = await student()
      saved = (await api(token, 'v4.me')).result
    })
    const source = state(orig)
    assert.equal(source.schema, 4)
    local('backup.mjs', 'backup', orig, snap)
    const before = key(snap)
    local('migrate.mjs', snap, orig + '.migrated')
    assert.equal(key(snap), before)
    for (const file of [orig + '.migrated', orig]) {
      await start(stage, file, async () => {
        const { token } = await api('', 'login', { code })
        const { result } = await api(token, 'v4.me')
        for (const k of ['coins', 'personal', 'low', 'tickets', 'dust', 'gear', 'bag'])
          assert.deepEqual(result[k], saved[k], k)
        assert(result.ex.petBook.rabbit)
      })
      assert.equal(state(file).schema, 6)
    }
    const backups = orig + '.backups'
    const pre = readdirSync(backups).filter((f) => f.startsWith('pre-beta1-'))
    assert.equal(pre.length, 1)
    assert.deepEqual(state(join(backups, pre[0])), source)
    local('backup.mjs', 'restore', join(backups, pre[0]), orig + '.rollback')
    await start(prev, orig + '.rollback', async () => {
      const { token } = await api('', 'login', { code })
      assert.equal((await api(token, 'v4.me')).result.coins, saved.coins)
    })
    console.log(
      'PASS original Alpha5 server-created sample → schema 6 (offline and auto), verified pre-upgrade copy and rollback to original Alpha5',
    )
  }
  console.log('PASS runtime sha256', key(runtime))
} finally {
  rmSync(root, { recursive: true, force: true })
}
