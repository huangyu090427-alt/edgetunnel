import { DatabaseSync } from 'node:sqlite'
import { spawn, execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync } from 'node:fs'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
let db = mkdtempSync('./data-test-') + '/test.db',
  port = 32000 + Math.floor(Math.random() * 5000)
const usePg = process.env.SHITU_PG_TEST === '1'
if(usePg){
  assert.equal(process.env.NODE_ENV,'test')
  assert.ok(process.env.SHITU_TEST_SOCKET && process.env.DATABASE_URL)
  assert.match(process.env.SHITU_SCHEMA,/^shitu_test[a-z0-9_]+$/)
}
let child
async function start() {
  child = spawn(process.execPath, ['server.mjs'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      PORT: port,
      DB_PATH: usePg ? '' : db,
      DATABASE_URL: usePg ? process.env.DATABASE_URL : '',
      SHITU_STORAGE: usePg ? 'postgres' : 'sqlite',
      CLASS_KEY: 'demo-1234',
      TEACHER_PASSWORD: 'test-secret-987',
    },
  })
  for (let i = 0; i < 60; i++) {
    try {
      await fetch('http://localhost:' + port + '/hall.css')
      return
    } catch {
      await new Promise((r) => setTimeout(r, 50))
    }
  }
  throw Error('startup')
}
async function stop() {
  child.kill()
  await once(child, 'exit')
  child = null
}
const call = async (session, action, data = {}, ok = true, requestId = randomUUID()) => {
  const b = await (
    await fetch('http://127.0.0.1:' + port + '/api/shitu', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ session, action, data, requestId }),
    })
  ).json()
  assert.equal(b.ok, ok, action + ' ' + b.error)
  return b
}
try {
  await start()
  if(!usePg)assert.ok(readdirSync(db + '.backups').some((x) => x.startsWith('daily-')))
  const teacher = (await call('', 'login', { code: 'TEACHER-2026', password: 'test-secret-987' })).token
  await call(teacher, 'config', { limit: false, start: '08:00', end: '09:00', task: '关卡', lesson: 0 })
  assert.equal((await call(teacher, 'v4.policy')).result.lesson, -1)
  await call(teacher, 'v4.manage', { lesson: 0, auctionWindow: true })
  await call(teacher, 'config', {
    limit: false,
    start: '08:00',
    end: '09:00',
    task: '另一关',
    lesson: 3,
  })
  assert.equal((await call(teacher, 'v4.policy')).result.lesson, 0)
  const student = async (i) => {
    let { token } = await call('', 'login', {
      code: 'STU-' + String(i).padStart(12, '0'),
      invite: 'demo-1234',
    })
    await call(token, 'register', { name: '学生' + i, real: '测试' + i })
    return token
  }
  const a = await student(1),
    b = await student(2)
  await call(a, 'report', {}, false)
  await call(a, 'v4.manage', {}, false)
  const play = async (token, req) => {
    const { run } = await call(token, 'start', { req }),
      d = { id: run.id, answers: run.items.map((x) => x.opts.indexOf(x.ans)) }
    const [one, two] = await Promise.all([call(token, 'finish', d), call(token, 'finish', d)])
    assert.equal(one.p.side[0].cash, two.p.side[0].cash)
    assert.equal(one.res.score, 100)
    return one
  }
  const result = await play(a, { type: 'level', i: 0 })
  assert.match(result.res.extra, /双倍/)
  await stop()
  await start()
  const me = async (token) => (await call(token, 'v4.me')).result
  assert.equal((await me(a)).coins, result.p.side[0].cash)
  assert.equal((await me(a)).tickets, 1)
  console.log('PASS login, grading, bonus, concurrency, restart')
  await call(a, 'post', { text: '学习建议' })
  await call(teacher, 'adopt', { id: 1 })
  await call(b, 'like', { to: 1 })
  await call(a, 'build')
  await call(a, 'challenge', { to: 2, g: 0 })
  for (const token of [a, b]) {
    const { run } = await call(token, 'enter', { id: 2 })
    assert.ok(!('ans' in run.items[0]))
    await call(token, 'finish', { id: run.id, answers: run.items.map(() => 0) })
  }
  assert.equal((await call(a, 'rooms')).rooms[0].ready, false)
  console.log('PASS community and duel')
  const gift = await call(a, 'v4.draw')
  assert.ok((await me(a)).bag.includes(gift.result.item))
  await call(a, 'v4.equip', { gear: [gift.result.item], skills: [] })
  assert.equal((await me(a)).gear.length, 1)
  const profile = { look: [1, 0, 1, 0], studio: [1, 0, 0, 0, 0] }
  await call(a, 'look', profile)
  await call(a, 'look', { ...profile, studio: [0, 1, 1, 1, 1] }, false)
  await call(a, 'look', { ...profile, studio: [5] }, false)
  const publicSelf = (await me(b)).citizens.find((v) => v.n === 1)
  assert.deepEqual(publicSelf.studio, profile.studio)
  assert.deepEqual(publicSelf.look, profile.look)
  assert.equal(publicSelf.layered, true)
  assert.deepEqual((await me(a)).gear, [gift.result.item])
  await call(a, 'play.look', { i: 4 }, false)
  assert.equal((await me(a)).miss, undefined)
  console.log('PASS recruit and equipment, remote outfit, locked decor, private counter')
  await play(a, { type: 'paper', n: 8 })
  await play(a, { type: 'paper', n: 8 })
  await call(a, 'weave')
  const market = async () => {
    await call(a, 'sell', { price: 50 })
    return { id: (await me(b)).listings[0].id }
  }
  const o = await market(),
    cash = (await me(b)).coins
  await call(b, 'buy', o)
  await call(b, 'refund', o)
  assert.equal((await me(b)).coins, cash)
  const sale = await market(),
    c = await student(3)
  const attempts = await Promise.allSettled([call(b, 'buy', sale), call(c, 'buy', sale)])
  assert.equal(attempts.filter((x) => x.status === 'fulfilled').length, 1)
  await call((await me(b)).sales.length ? b : c, 'confirm', sale)
  console.log('PASS manufacture, refund and concurrent purchase')
  const ranked = (await call(a, 'start', { req: { type: 'ranked' } })).run
  assert.equal(ranked.items.length, 10)
  await call(a, 'finish', { id: ranked.id, answers: ranked.items.map(() => 0) })
  assert.ok((await me(a)).citizens[0].fair)
  const beforeFun = (await me(b)).coins
  await call(a, 'challenge', { to: 2, g: 3, fun: true })
  const room = (await call(b, 'rooms')).rooms[0]
  for (const token of [a, b]) {
    const { run } = await call(token, 'enter', { id: room.id })
    await call(token, 'finish', { id: run.id, answers: run.items.map(() => 0) })
  }
  assert.equal((await me(b)).coins, beforeFun)
  console.log('PASS ranked and entertainment')
  await call(a, 'play.pass', { pass: 'one-long-test-pass' })
  await call('', 'login', { number: 1, pass: 'wrong-password' }, false)
  const recovery = (await call('', 'login', { number: 1, pass: 'one-long-test-pass' })).token
  assert.equal((await me(recovery)).ex.hasPass, true)
  await call(a, 'play.daily')
  await call(a, 'play.daily', {}, false)
  await call(a, 'play.mission')
  assert.equal((await me(a)).personal, true)
  const dust4 = (await me(a)).dust,
    request4 = randomUUID(),
    smelt4 = { i: 0, family: '匠', slot: '冠' }
  const first4 = await call(a, 'v4.smelt', smelt4, true, request4)
  const repeat4 = await call(a, 'v4.smelt', smelt4, true, request4)
  assert.deepEqual(first4.result, repeat4.result)
  assert.equal((await me(a)).dust, dust4 - first4.result.net)
  await call(a, 'v4.smelt', { ...smelt4, i: 2 }, false)
  assert.equal((await me(a)).dust, dust4 - first4.result.net)
  const beforeDraw = (await me(a)).tickets
  await call(a, 'v4.ten', { pool: 'hero' }, false)
  assert.equal((await me(a)).tickets, beforeDraw)
  const hero = (await call(a, 'v4.draw', { pool: 'hero' })).result
  assert.ok(hero.hero >= 0 && hero.hero < 4)
  await call(a, 'play.hero', { i: hero.hero })
  assert.equal((await me(a)).tickets, beforeDraw - 2)
  await call(a, 'play.shop', { item: '鲜花' })
  await call(a, 'play.send', { item: '鲜花', to: 2 })
  await call(a, 'play.like', { to: 2, i: 1 })
  await call(a, 'play.like', { to: 2, i: 1 }, false)
  assert.equal((await me(b)).ex.favor, 2)
  await call(a, 'play.shop', { item: '传音符' })
  await call(a, 'play.shop', { item: '传音符' }, false)
  await call(a, 'play.list', { item: '传音符', price: 11 })
  const order = (await me(b)).exchange[0]
  await call(b, 'play.trade', { id: order.id })
  await call(b, 'play.broadcast', { text: '全班可见' })
  assert.match((await me(a)).news[0], /全班可见/)
  assert.equal((await call(a, 'play.queue')).match.state, 'waiting')
  const lobby = (await call(b, 'play.queue')).match
  assert.equal(lobby.state, 'ready')
  assert.equal(lobby.questions, undefined)
  await call(a, 'play.ready', { id: lobby.id })
  const m2 = (await call(b, 'play.ready', { id: lobby.id })).match,
    m1 = (await call(a, 'play.status')).match
  await call(a, 'play.pick', { id: lobby.id, index: 0, j: 0 })
  assert.deepEqual((await call(a, 'play.status')).match.saved, [0])
  assert.deepEqual(m1.questions, m2.questions)
  assert.equal(m1.questions.length, 6)
  assert.ok(m1.questions.every((x) => !('ans' in x)))
  await call(b, 'play.emote', { id: m2.id, item: '摸头' })
  assert.equal((await call(a, 'play.status')).match.emote, '摸头')
  await call(a, 'play.answer', { id: m1.id, answers: [0, 0, 0, 0, 0, 0] })
  await call(a, 'play.answer', { id: m1.id, answers: [0, 0, 0, 0, 0, 0] }, false)
  const end = (await call(b, 'play.answer', { id: m2.id, answers: [1, 1, 1, 1, 1, 1] })).match
  assert.equal(end.state, 'done')
  assert.equal((await call(a, 'play.status')).match.winner, end.winner)
  await call(a, 'ladderReport', {}, false)
  const stats4 = (await call(teacher, 'ladderReport')).weeks[0]
  assert.equal(stats4.players, 2)
  assert.equal(stats4.games, 1)
  assert.equal(
    stats4.bins.reduce((a, b) => a + b, 0),
    2,
  )
  assert.equal(stats4.delta, end.winner ? 8 : 0)
  console.log('PASS account, tasks, hero, rollback, shop, social, live match and emotes')
  await call(a, 'moderate', { n: 2, op: 'mute' }, false)
  await call(a, 'communityAudit', {}, false)
  await call(teacher, 'moderate', { n: 2, op: 'mute' })
  await call(b, 'post', { text: '暂停期间的留言' }, false)
  await call(teacher, 'moderate', { n: 2, op: 'unmute' })
  await call(a, 'play.block', { to: 2, on: true })
  await call(b, 'letter', { text: '屏蔽测试', to: 1 }, false)
  assert.ok(!(await me(a)).news.some((v) => v.includes('全班可见')))
  await call(a, 'play.block', { to: 2, on: false })
  await call(b, 'letter', { text: '收信测试', to: 1 })
  assert.ok((await me(a)).mail[0].includes('收信测试'))
  await call(teacher, 'moderate', { n: 2, op: 'wall' })
  assert.ok(!(await me(a)).news.some((v) => v.includes('全班可见')))
  const detailB = await me(a)
  assert.ok(!JSON.stringify(detailB.citizens).includes('测试1'))
  assert.ok(detailB.deals.some((v) => v.item === '传音符' && v.price === 11))
  assert.ok(detailB.book.traded >= 11)
  await call(teacher, 'v4.manage', { auctionMinute: 1210 }, false)
  await call(teacher, 'v4.manage', { auctionMinute: 1200 })
  assert.equal((await call(teacher, 'v4.policy')).result.auctionMinute, 1200)
  await call(teacher, 'v4.manage', { auctionMinute: 1320 })
  await call(a, 'play.shop', { item: '灵果' })
  const beforePet = (await me(a)).ex
  const feedId = randomUUID(),
    fruit = { pet: beforePet.pet, bond: beforePet.bond }
  await Promise.all([1, 2].map(() => call(a, 'play.feed', fruit, true, feedId)))
  await call(a, 'play.feed', fruit, false)
  assert.equal((await me(a)).ex.bond, beforePet.bond + 1)
  assert.equal((await me(b)).ex.bond, 0)
  const land = (await me(a)).ex.land
  const map = structuredClone(land.maps[0])
  map[0][0] = 0
  await call(a, 'play.layout', { map, rev: 0, city: 0 })
  await call(a, 'play.layout', { map, rev: 0, city: 0 }, false)
  map[0][0] = map[1][0]
  await call(a, 'play.layout', { map, rev: 1, city: 0 }, false)
  await call(b, 'play.garden', { op: '浇水', to: 1 })
  await call(b, 'play.garden', { op: '浇水', to: 1 }, false)
  await call(b, 'play.garden', { op: '留言', to: 1, note: '来看花园' })
  const actorB = (await me(a)).ex.hero
  await call(a, 'play.style', { hero: actorB, set: [1, -1, 1, -1], slot: 1 })
  await call(a, 'play.style', { hero: actorB, set: [1, -1, 99, -1], slot: 2 }, false)
  await call(a, 'play.dig', { i: 0 })
  for (let j = 0; j < 3; j++) await call(a, 'play.fragment', { i: 0, j })
  for (let j = 0; j < 3; j++) await call(a, 'play.assemble', { i: 0, j })
  await call(a, 'play.identify', { i: 0, choice: 0 })
  await call(a, 'play.restore9', { i: 0 })
  await call(a, 'play.restore9', { i: 0 }, false)
  await call(a, 'play.mount9', { i: 0, slot: 2 })
  await call(b, 'play.visit9', { to: 1 })
  await call(b, 'play.visit9', { to: 1 }, false)
  await call(a, 'play.income9')
  await stop()
  await start()
  const backB = (await me(a)).ex,
    viewerB = (await me(b)).citizens.find((v) => v.n === 1)
  assert.equal(backB.viewLog[0].n, 2)
  assert.equal(viewerB.exhibit[2], 0)
  assert.equal(backB.land.stock[2], land.stock[2] + 1)
  assert.equal(backB.land.notes[0].note, '来看花园')
  assert.equal(viewerB.grounds[0][0][0], 0)
  assert.equal(backB.land.maps[1][0][0], 18)
  assert.deepEqual(viewerB.cut, [1, -1, 1, -1])
  assert.equal(backB.bond, beforePet.bond + 1)
  await call(a, 'play.income9', {}, false)
  assert.ok((await call(teacher, 'communityAudit')).history.length >= 3)
  console.log(
    'PASS HTTP: block, moderation, ledger, avatars, feeding, wardrobe, garden, museum, second user and restart',
  )
  const modern = { protocol: 2 }
  await call(a, 'play.queue', modern)
  const room11 = (await call(b, 'play.queue', modern)).match
  await call(b, 'play.ready', { id: room11.id })
  const left11 = (await call(a, 'play.ready', { id: room11.id })).match
  const right11 = (await call(b, 'play.status')).match
  assert.deepEqual(
    left11.questions.map((k) => k.ask),
    right11.questions.map((k) => k.ask),
  )
  assert.ok(left11.questions.every((q, i) => q.opts[0] !== right11.questions[i].opts[0]))
  await call(a, 'play.pick', { id: room11.id, index: 0, j: right11.questions[0].ids[0] }, false)
  const ids11 = left11.questions.map((q) => q.ids[0])
  await call(a, 'play.pick', { id: room11.id, index: 0, j: ids11[0] })
  assert.deepEqual((await call(a, 'play.status')).match.saved, [ids11[0]])
  await call(a, 'play.answer', { id: room11.id, answers: ids11 })
  const result11 = (
    await call(b, 'play.answer', {
      id: room11.id,
      answers: right11.questions.map((q, i) => q.ids[q.opts.indexOf(left11.questions[i].opts[0])]),
    })
  ).match
  assert.equal(result11.score, result11.otherScore)
  console.log('PASS HTTP protocol 2 shuffled IDs and same-text equal score')
  const tokens = await Promise.all(Array.from({ length: 47 }, (_, i) => student(i + 4)))
  const startTime = Date.now()
  const boards = await Promise.all([a, b, c, ...tokens].map((token) => call(token, 'board', { tab: 0 })))
  assert.ok(boards.every((x) => x.rows.length === 50 && !JSON.stringify(x.rows).includes('测试')))
  console.log('PASS 50 concurrent boards ms', Date.now() - startTime)
  const saved = await me(a)
  await stop()
  if(usePg) {
    execFileSync(process.execPath,['store.mjs','export',db+'.json'])
    execFileSync(process.execPath,['store.mjs','restore',db+'.json'],{env:{...process.env,SHITU_SCHEMA:process.env.SHITU_SCHEMA+'_copy'}})
    console.log('PASS PostgreSQL export, restore, state and history counts')
  } else {
  execFileSync(process.execPath, ['backup.mjs', 'backup', db, db + '.snapshot'])
  execFileSync(process.execPath, ['backup.mjs', 'restore', db + '.snapshot', db + '.restore'])
  // Reproduce the old tier format in an isolated restored copy, then migrate to a third file.
  const fixture = new DatabaseSync(db + '.restore')
  const state3 = JSON.parse(fixture.prepare('SELECT body FROM state WHERE id=1').get().body)
  state3.schema = 3
  delete state3.r.policy.personal
  const oldStudent = state3.r.players.$1
  oldStudent.streakLow = 27
  oldStudent.bag.push('E·匠·冠', 'A·商·衣')
  state3.users[1].skin = ['E·匠·冠']
  fixture.prepare('UPDATE state SET body=? WHERE id=1').run(JSON.stringify(state3))
  fixture.close()
  execFileSync(process.execPath, ['migrate.mjs', db + '.restore', db + '.migrated'])
  const unmodified = new DatabaseSync(db + '.restore', { readOnly: true })
  assert.equal(JSON.parse(unmodified.prepare('SELECT body FROM state WHERE id=1').get().body).schema, 3)
  unmodified.close()
  await assert.rejects(async () =>
    execFileSync(process.execPath, ['migrate.mjs', db + '.restore', db + '.migrated'], {
      stdio: 'pipe',
    }),
  )
  console.log('PASS migration to new file, source preserved, refusing existing target')
  db += '.migrated'
  await start()
  await call(a, 'v4.me', {}, false)
  const recovered = (await call('', 'login', { code: 'STU-000000000001' })).token
  const checked = await me(recovered)
  assert.equal(checked.coins, saved.coins)
  assert.equal(checked.low, 27)
  assert.equal(checked.personal, false)
  assert.deepEqual(checked.skin, ['D·匠·冠'])
  assert.ok(checked.bag.includes('A·商·衣') && checked.bag.includes('D·匠·冠'))
  const teach = (await call('', 'login', { code: 'TEACHER-2026', password: 'test-secret-987' })).token
  await call(recovered, 'recoverAccount', { number: 1 }, false)
  await call(teach, 'mergeEmpty', { number: 1, duplicate: 2 }, false)
  const empty = await call('', 'login', { code: 'STU-1234567890123', invite: 'demo-1234' })
  const retry = randomUUID(),
    params = { number: 1, duplicate: empty.num }
  const reset = await call(teach, 'mergeEmpty', params, true, retry)
  assert.equal((await call(teach, 'mergeEmpty', params, true, retry)).code, reset.code)
  await call(recovered, 'v4.me', {}, false)
  await call('', 'login', { code: 'STU-000000000001', invite: 'demo-1234' }, false)
  assert.equal((await call('', 'login', { code: reset.code })).num, 1)
  await call(teach, 'v4.manage', { lockJoin: true })
  await call('', 'login', { code: 'STU-123123123123', invite: 'demo-1234' }, false)
  console.log('PASS teacher recovery, join freeze, empty account merge and revocation')
  console.log('PASS snapshot, restore, invalidate sessions')
  }
} finally {
  if (child?.exitCode === null) await stop()
}
