import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fresh, prize, makeRun, finish } from './server/legacy.mjs'
import { tick as daily, action, view } from './server/society.mjs'
import { social, tick as advance, extension } from './server/world.mjs'
import { auctionTimes, clockCN } from './rules40.mjs'
import { ensurePlayer, init, openLot, settle, handle } from './server/core.mjs'
import { account, funds } from './server/accounts.mjs'
import { upgrade } from './server/upgrade.mjs'
const monday = Date.parse('2026-03-02T00:00:00+08:00'),
  H = 3600000,
  D = 24 * H
const realNow = Date.now
let t = monday + H,
  seq = 0
Date.now = () => t
const r = init()
const v4 = (user, action, data = {}) =>
  handle(
    (_, fn) => fn(r),
    {
      teacher: user === 0,
      authorizedClasses: ['s'],
      user: String(user),
      classId: 's',
      realm: 's',
      leisure: true,
    },
    { action, data, requestId: 't' + ++seq },
  )
const expected = auctionTimes(r.policy, t)
assert.equal(expected.live, monday + 70 * H)
assert.equal(expected.end, monday + 70.5 * H)
const first = ensurePlayer(r, '1')
first.bag = ['SSR·星·衣', 'A·匠·冠']
first.gear = []
openLot(r, { lot: 'a', item: first.bag[0], owner: '1', min: 10 }, t)
openLot(r, { lot: 'b', item: first.bag[0], owner: '1', min: 10 }, t)
await v4(0, 'v4.manage', { auctionMinute: 1200 })
assert.equal(r.lots.$a.end, monday + 68.5 * H)
const buyers = [2, 3].map((i) => ensurePlayer(r, String(i)))
for (const p of buyers) p.coins = 400
await assert.rejects(v4(2, 'v4.bid', { lot: 'a', amount: 160 }))
t = monday + 44 * H
for (const i of [2, 3]) await v4(i, 'v4.bid', { lot: 'a', amount: 160 })
await v4(0, 'v4.manage', { auctionMinute: 1350 })
assert.equal(auctionTimes(r.policy, t).minute, 1200)
assert.equal(auctionTimes(r.policy, t + 7 * D).minute, 1350)
const restart = JSON.parse(JSON.stringify(r))
assert.equal(settle(restart, monday + 68 * H).length, 0)
assert.equal(settle(restart, monday + 69 * H).length, 2)
assert.equal(settle(restart, monday + 9 * D).length, 0)
assert.equal(restart.lots.$a.winner, '2')
assert.equal(restart.players.$3.coins, 400)
assert.equal(restart.players.$1.bag[0], 'A·匠·冠')
assert.equal(Object.values(restart.players).reduce((v, u) => v + u.coins, 0) + restart.treasury, 800)
assert.equal(restart.players.$2.bag[0], 'SSR·星·衣')
console.log(
  'PASS adjusted Wednesday, next-week change, tie order, unsold item, stored bids, restart, tax and refund',
)
t = monday + H
const users = Array.from({ length: 8 }, (_, i) => ({
  n: i + 1,
  p: fresh('临时' + i),
  mail: [],
  week: clockCN(t).weekId,
}))
const s = {
  r: init(),
  users: Object.fromEntries(users.map((u) => [u.n, u])),
  seq: 0,
  rooms: [],
  roles: {},
  gifts: [],
  sales: [],
  party: [],
  notes: [],
  listings: [],
  jobs: {},
}
const q = (i) => ensurePlayer(s.r, String(i)),
  act = (n, a, d = {}) => action(s, s.users[n], users, t, a, d, (x) => x)
const other = (n, a, d = {}) => social(s, s.users[n], users, a, d, t, (x) => x)
const tick = () => {
  for (const u of users) u.week = clockCN(t).weekId
  daily(s, users, t)
  advance(s, users, t)
}
tick()
assert.equal(s.pm || 0, 0)
assert.throws(() => act(1, 'propose', { kind: '书院' }))
for (const u of users) {
  s.r.members['$' + u.n] = 1
  act(u.n, 'seat', { price: 20 - u.n })
}
assert.equal(funds(s).escrow, 124)
const pre = funds(s)
t = monday + 70 * H
tick()
account(s, pre, t, 'tick')
assert.equal(s.seats.length, 6)
assert.equal(s.r.treasury, 99)
assert.equal(funds(s).escrow, 0)
assert.equal(s.users[7].p.side[0].cash, 100)
assert.equal(funds(s).total, 800)
assert.throws(() => act(8, 'seat', { price: 9 }))
tick()
assert.equal(s.r.treasury, 99)
assert.throws(() => act(2, 'propose', { kind: '工坊' }))
act(1, 'propose', { kind: '书院' })
act(1, 'ballot', { yes: true })
t += D
tick()
assert.ok(!s.policies.includes('书院'))
assert.equal(s.r.treasury, 99)
act(2, 'propose', { kind: '书院' })
for (let n = 1; n <= 4; n++) act(n, 'ballot', { yes: true })
t += D
tick()
assert.ok(s.policies.includes('书院'))
assert.equal(s.r.treasury, 59)
assert.throws(() => act(3, 'propose', { kind: '济困' }))
s.roles['人事'] = 3
other(3, 'wage')
assert.throws(() => other(3, 'wage'))
assert.equal(s.r.treasury, 54)
s.r.treasury = 0
s.roles['商务'] = 1
assert.throws(() => other(1, 'wage'))
const item = 'SSR·星·冠'
q(1).bag.push(item)
assert.throws(() => act(1, 'list', { item, price: 5 }))
assert(q(1).bag.includes(item))
const x = q(1).ex
x.bag.青龙 = 1
act(1, 'pet', { item: '青龙' })
act(1, 'exhibit', { pet: '青龙' })
assert.throws(() => act(1, 'list', { item: '青龙', price: 20 }))
act(1, 'pet', { item: '兔' })
assert.throws(() => act(1, 'list', { item: '青龙', price: 20 }))
act(1, 'exhibit', { follow: true, pet: '兔' })
act(1, 'list', { item: '青龙', price: 20 })
act(1, 'trade', { id: s.exchange[0].id })
assert.equal(x.bag.青龙, 1)
act(1, 'list', { item: '青龙', price: 20 })
act(2, 'trade', { id: s.exchange[0].id })
assert.throws(() => act(1, 'pet', { item: '青龙' }))
assert.equal(q(2).ex.bag.青龙, 1)
for (const u of users.slice(0, 3)) {
  u.p.estate.restored = [1]
  act(u.n, 'open')
}
act(1, 'raid', { to: 3 })
assert.throws(() => act(2, 'raid', { to: 3 }))
t += H + 1
tick()
assert(!q(3).ex.lost)
assert(!x.loan)
act(3, 'defend')
assert.throws(() => act(2, 'raid', { to: 3 }))
t = monday + 7 * D
tick()
assert(!q(3).ex.safe)
console.log(
  'PASS six seats, governance quorum, policy gates, wage caps, escrow, pet transfer, loan expiry and security',
)
const bank = JSON.parse(readFileSync('bank35.json'))
assert.equal(bank.bank.length, 400)
assert.equal(bank.levels.length, 24)
assert.equal(new Set(bank.bank.map((v) => v.id)).size, 400)
for (const v of bank.bank) {
  assert(v.q && v.note && v.a.length === 4 && v.a.every((k) => typeof k === 'string' && k.trim()))
  assert.equal(new Set(v.a).size, 4, v.id)
}
const p = fresh('复习')
for (let i = 0; i < 2; i++) {
  const run = makeRun(p, { type: 'paper', g: 3, n: 6 })
  const res = finish(
    p,
    run,
    run.items.map((v) => (v.opts.indexOf(v.ans) + i) % v.opts.length),
  )
  assert.equal(res.right, i ? 0 : 6)
}
assert(Object.keys(p.wrong).length >= 6)
t += 2 * D
const review = makeRun(p, { type: 'review', g: 3, n: 6, due: true })
const answer = finish(
  p,
  review,
  review.items.map((v) => v.opts.indexOf(v.ans)),
)
assert.equal(answer.right, review.items.length)
assert(answer.report.some((v) => v.advanced))
const old = {
  schema: 4,
  r: {
    players: { $1: { ex: { ...ShuRules.fresh(), bond: 8, dye: true, materials: 17 } } },
    policy: { personal: false },
  },
  users: {},
}
upgrade(old)
const oldcopy = structuredClone(old)
upgrade(old)
assert.deepEqual(oldcopy, old)
assert.equal(old.r.policy.personal, false)
assert.equal(old.r.players.$1.ex.petBook.rabbit.bond, 8)
assert.equal(old.r.players.$1.ex.materials, 17)
console.log(
  'PASS bank structure, consecutive right/wrong and due review, Alpha 5 pet and pity migration',
)
// Poll at actual cutoffs. A general election must reopen voluntary membership.
t = monday + 7 * D + 21 * H
tick()
s.pm = 1
q(8).ex.heroes[q(8).ex.hero] = 6
other(1, 'dissolve')
assert.equal(s.pm, 0)
assert(s.revote)
assert.throws(() => act(2, 'propose', { kind: '书院' }))
const roster = extension(s, s.users[1], users, t)
view(s, s.users[1], users, t, roster)
assert(roster.hidden)
for (const member of roster.citizens)
  for (const key of ['power', 'rating', 'points', 'knowledge']) assert(!Object.hasOwn(member, key))
t += 12 * H
tick()
assert.equal(s.pm, 8)
assert.equal(Object.keys(s.r.members).length, 6)
assert(s.r.electedUntil > t)
assert(!s.revote)
const join = () =>
  handle(
    (_, fn) => fn(s.r),
    { user: '7', classId: 's', realm: 's', leisure: true },
    { action: 'v4.join', requestId: 'register' + ++seq },
  )
await assert.rejects(join(), /改选席位/)
t = s.r.electedUntil
tick()
await join()
assert(s.r.members.$7)
s.r.members = { $1: 1, $2: 1, $3: 1 }
s.pm = 1
other(1, 'dissolve')
t += 12 * H
tick()
assert.equal(s.pm, 0)
assert(!s.revote)
assert(!s.r.electedUntil)
console.log(
  'PASS snap election, sealed rankings, six of eight seats by power, regular handover, caretaker below quorum',
)
Date.now = realNow
