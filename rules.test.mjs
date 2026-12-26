import {serverRoll} from './server/core.mjs'
import assert from 'node:assert/strict'
import {
  init,
  ensurePlayer,
  openLot,
  settle,
  openMotion,
  closeMotion,
  bonus,
  handle,
} from './server/core.mjs'
import { scale, progress, taxIncrement } from './rules40.mjs'
import { tick, social, extension } from './server/world.mjs'
import { fresh } from './server/legacy.mjs'
const mon = Date.parse('2026-01-05T09:00:00+08:00'),
  H = 3600000
for (const [n, c] of [
  [50, 12],
  [100, 24],
  [140, 34],
])
  assert.equal(scale(n).lots, c)
assert.deepEqual(progress([8, 4, 4]), { tier: 5, points: 12 })
assert.equal(taxIncrement(990, 110), 5)
const s = init(),
  a = ensurePlayer(s, '1'),
  b = ensurePlayer(s, '2'),
  c = ensurePlayer(s, '3')
a.bag = ['A·星·衣', 'A·星·衣']
for (const lot of ['one', 'two']) openLot(s, { lot, owner: '1', item: a.bag[0], min: 20 }, mon)
const one = s.lots.$one
one.bids = { $2: 55, $3: 55 }
one.seq = { $2: 2, $3: 1 }
assert.equal(settle(s, mon + 60 * H).length, 0)
assert.equal(settle(s, mon + 62 * H).length, 2)
assert.equal(settle(s, mon + 63 * H).length, 0)
assert.equal(one.winner, '3')
assert.equal(b.coins, 55)
assert.equal(a.coins + s.treasury, 55)
assert.equal(a.bag.length, 1)
a.gear = ['S·星·冠', 'S·星·衣', 'S·匠·履', 'S·匠·佩']
a.buffs = { bless: mon + H, forge: mon + H }
assert.equal(bonus(a, mon).rate, 180)
assert.equal(bonus(a, mon).dust, 185)
console.log('PASS settlement, escrow, gear and tax')
const users = Array.from({ length: 6 }, (_, i) => ({ n: i + 1, p: fresh('学子' + i), mail: [] }))
const world = {
  r: init(),
  users: Object.fromEntries(users.map((x) => [x.n, x])),
  seq: 0,
  notes: [],
  rooms: [],
}
let t = mon
const doIt = (n, a, d = {}) => social(world, users[n - 1], users, a, d, t, (x) => x)
const step = () => {
  for (const x of users) ensurePlayer(world.r, String(x.n)).coins = x.p.side[0].cash
  tick(world, users, t)
}
step()
doIt(1, 'candidate')
doIt(2, 'elect', { to: 1 })
t += 12 * H
step()
assert.equal(world.pm, 1)
doIt(1, 'appoint', { role: '议长', to: 2 })
doIt(3, 'gift', { to: 1, amount: 11 })
doIt(1, 'respond', { id: 1, yes: true })
assert.ok(!world.gifts[0].conflict)
doIt(1, 'appoint', { role: '财政', to: 3 })
doIt(4, 'sign', { id: 1 })
doIt(5, 'sign', { id: 1 })
doIt(2, 'review', { id: 1 })
assert.equal(world.r.treasury, 11)
for (let i = 1; i <= 6; i++) world.r.members['$' + i] = t
doIt(2, 'motion', { fee: 4 })
world.r.motion.votes = { $1: true, $2: true }
t += 26 * H
step()
assert.equal(world.r.policy.fee, 4)
assert.equal(Object.keys(world.r.lots).length, 12)
t += 26 * H
step()
assert.ok(Object.values(world.r.lots).every((l) => l.status === 'closed'))
console.log('PASS election, gifts, investigation, fee motion and weekly catalog')
const q = init(),
  user = ensurePlayer(q, '2'),
  ctx = { user: '2', classId: 'A', realm: 'A', leisure: true }
let seq = 0
const exec = (action, data = {}, requestId = 'req' + ++seq) =>
  handle((_, fn) => fn(q), ctx, { action: 'v4.' + action, data, requestId })
user.dust = 300
user.tickets = 2
for (const card of ['lens', 'clock', 'echo']) await exec('craft', { card })
await exec('equip', { skills: ['lens', 'clock'], gear: [] })
await exec('use', { card: 'lens', slot: '履' })
const end = user.buffs.lens
await exec('use', { card: 'clock' })
assert.equal(user.buffs.lens, end + 6 * H)
await assert.rejects(exec('equip', { skills: ['echo'], gear: [] }))
user.low = 19 // legacy data is ignored
const first = await exec('draw', {}, 'once')
assert.ok(first.item)
assert.equal(first.remaining, undefined)
await exec('draw', {}, 'once')
assert.equal(user.tickets, 1)
q.miss = 1199
assert.match((await exec('draw')).item, /^SSR·/)
user.tickets = 20
user.coins = 1000
assert.equal((await exec('ten', { pool: 'hero' }, 'tenheroes')).length, 10)
assert.equal(user.tickets, 0)
assert.equal((await exec('ten', { pool: 'hero' }, 'tenheroes')).length, 10)
console.log('PASS card slots, timer, rarity and request replay')
import * as society from './server/society.mjs'
const S = globalThis.ShuRules
const guild = {
  listings: [],
  r: init(),
  users: {},
  rooms: [],
  notes: [],
  seq: 0,
  roles: {},
  jobs: {},
  pm: 1,
  party: [],
  gifts: [],
}
const group = Array.from(
  { length: 7 },
  (_, i) => (guild.users[i + 1] = { p: fresh('同窗' + i), n: i + 1, week: 'test', mail: [], income: 0 }),
)
let now = mon
const advance = () => society.tick(guild, group, now)
const act = (n, type, d = {}) => society.action(guild, group[n - 1], group, now, type, d, (x) => x)
advance()
for (let i = 1; i <= 7; i++) guild.r.members['$' + i] = now
for (let i = 1; i <= 7; i++) act(i, 'seat', { price: i })
const firstUser = ensurePlayer(guild.r, '1')
firstUser.bag.push('SSR·星·衣', 'A·匠·冠')
assert.throws(() => act(1, 'list', { item: 'SSR·星·衣', price: 10 }))
act(1, 'list', { item: 'A·匠·冠', price: 10 })
act(2, 'trade', { id: guild.seq })
assert.ok(ensurePlayer(guild.r, '2').bag.includes('A·匠·冠'))
act(1, 'propose', { kind: '税制', rate: 6, rates: [5, 8, 12, 20], salary: 12 })
for (let i = 1; i <= 3; i++) act(i, 'ballot', { yes: true })
now += 25 * H
advance()
assert.equal(guild.r.levy, 6)
now = mon + 61 * H
advance()
assert.equal(guild.seats.length, 6)
assert.ok(!guild.seats.includes(1))
assert.equal(group[0].p.side[0].cash, 110)
const taxState = init(),
  bidder = ensurePlayer(taxState, '2')
bidder.coins = 1000
openLot(taxState, { lot: 'test', item: 'A·星·佩', min: 150 }, mon)
const lot = taxState.lots.$test
lot.reserves = { $2: 24 }
lot.bids = { $2: 200 }
lot.rates = { $2: 4 }
lot.seq = { $2: 1 }
bidder.coins -= 224
settle(taxState, now + H)
assert.equal(bidder.coins, 846)
assert.equal(lot.tax, 4)
assert.equal(S.stats(group[0].p, { gear: ['A', 'A', 'A', 'B'] }, firstUser.ex, now).suit, 0)
assert.equal(S.stats(group[0].p, { gear: ['A', 'A', 'A', 'S'] }, firstUser.ex, now).suit, 2)
for (const n of [1, 2]) {
  group[n - 1].p.estate.restored = [0]
  act(n, 'open')
}
act(1, 'raid', { to: 2 })
assert.equal(ensurePlayer(guild.r, '2').ex.lost.i, 0)
now += H
advance()
assert.equal(ensurePlayer(guild.r, '2').ex.lost, undefined)
act(1, 'stock', { i: 0, buy: true })
act(1, 'stock', { i: 0, buy: false })
assert.equal(firstUser.ex.holdings[0], 0)
console.log('PASS market, council tax, reserved seats, auction tax, set floors, exhibits, shares')
import { upgrade } from './server/upgrade.mjs'
import { maintain, rankPay } from './server/maintenance.mjs'
assert.equal(S.grades.length * 4 * 3, 108)
assert.equal(S.odds(100).at(-1), 0.03)
for (const rate of [100, 110, 150, 180])
  assert.equal(
    S.odds(rate).reduce((n, p) => n + Math.round(p * 10000), 0),
    1000000,
  )
const old = 'SR·匠·佩',
  modern = 'SSS·匠·佩'
const legacy = {
  users: { 1: { skin: [old], draws: [{ item: old }] } },
  r: {
    lots: { a: { item: old, status: 'open' }, b: { item: old, status: 'closed' } },
    players: { $1: { bag: [old], gear: [old], sealed: old, fragments: { 'SR·佩': 2, 'SSS·佩': 1 } } },
  },
  exchange: [{ item: old }],
}
upgrade(legacy)
upgrade(legacy)
const converted = legacy.r.players.$1
assert.deepEqual(
  [
    converted.bag[0],
    converted.gear[0],
    converted.sealed,
    legacy.users[1].skin[0],
    legacy.exchange[0].item,
    legacy.r.lots.a.item,
  ],
  Array(6).fill(modern),
)
assert.equal(legacy.r.lots.b.item, old)
assert.equal(legacy.users[1].draws[0].item, old)
assert.equal(converted.fragments['SSS·佩'], 3)
user.dust = 1000
user.tickets = 1
q.policy.personal = true
user.streakLow = 59
assert.match((await exec('draw')).item, /^(SSS|SSR)·/)
user.bag.push('A·星·衣', 'B·星·衣')
const recipe = { i: 0, slot: '衣', family: '星' },
  beforeDust = user.dust
const hit = await exec('smelt', recipe, 'forge1')
assert.ok(hit.converted)
assert.equal(user.dust, beforeDust - hit.net)
assert.deepEqual(await exec('smelt', recipe, 'forge1'), hit)
assert.equal(user.dust, beforeDust - hit.net)
for (let i = 0; i < 7; i++) await exec('smelt', { ...recipe, i: i % 3 })
assert.equal((await exec('alchemy')).top.length, 5)
const twin = ensurePlayer(q, '3')
twin.forge = structuredClone(user.forge)
assert.deepEqual(
  (await exec('alchemy')).rows.map((r) => r.rank),
  [1, 1],
)
twin.forge.week = 'previous'
assert.equal((await exec('alchemy')).rows.length, 1)
user.fragments = { 'SSS·佩': 3 }
await exec('redeem', { family: '匠', fragment: 'SSS·佩' })
assert.equal(user.fragments['SSS·佩'], 0)
assert.ok(user.bag.includes(modern))
await assert.rejects(exec('redeem', { family: '匠', fragment: 'SSS·佩' }))
group[0].goods = { 染料: 1, 可选配饰券: 1, 展柜饰品: 1 }
for (const item of ['染料', '团扇', '展柜饰品']) act(1, 'decorate', { item })
assert.throws(() => act(1, 'decorate', { item: '裙摆' }))
assert.equal(group[0].goods.可选配饰券, 0)
rankPay(guild, group, now)
for (const v of group) v.p.best[0] = { score: 100, time: v.n, stars: 3, when: guild.rankDay }
const money = group.map((v) => v.p.side[0].cash)
rankPay(guild, group, now + 7 * 24 * H)
rankPay(guild, group, now + 7 * 24 * H)
assert.deepEqual(
  group.map((v, i) => v.p.side[0].cash - money[i]),
  [11, 8, 5, 2, 1, 0, 0],
)
group[0].mail = Array(210).fill('test')
firstUser.awards.$old = { at: 1 }
guild.r.dedup.old = { at: 1 }
const archive = []
maintain(guild, now, (...row) => archive.push(row))
assert.equal(group[0].mail.length, 200)
assert.equal(archive.length, 3)
assert.equal(firstUser.awards.$old, undefined)
assert.equal(guild.r.dedup.old, undefined)
console.log(
  'PASS schema, odds, optional pity, alchemy replay, ties, fragment redemption, decor, rank payouts, archives',
)
// Confirm the nomination and approval trail survives a change of term.
doIt(1, 'appoint', { role: '人事', to: 4 })
doIt(5, 'gift', { to: 4, amount: 3 })
const proposal = world.gifts.at(-1)
doIt(4, 'respond', { id: proposal.id, yes: true })
doIt(4, 'nomination', { to: 5 })
doIt(1, 'hire', { to: 5 })
assert.equal(proposal.chain.nomination, 4)
assert.equal(proposal.chain.approval, 1)
const starting = users[5].p.side[0].cash
doIt(6, 'gift', { to: 4, amount: 5 })
doIt(1, 'dissolve')
assert.equal(users[5].p.side[0].cash, starting)
assert.equal(proposal.conflict, true)
assert.equal(world.revote.end, t + 12 * H)
assert.ok(!proposal.closed)
// SQLite serialization creates two independent records for the same match.
act(1, 'queue')
const fixture = act(2, 'queue').match
act(1, 'ready', { id: fixture.id })
act(2, 'ready', { id: fixture.id })
act(1, 'answer', { id: fixture.id, answers: Array(6).fill(0) })
guild.live = JSON.parse(JSON.stringify(guild.live))
const elo = firstUser.ex.rating
now += 121000
advance()
advance()
assert.equal(firstUser.ex.rating, elo + 20)
console.log('PASS nomination trail, dissolution escrow refund, serialized timeout single settlement')
// R4: deterministic checks for both possible results and stress the real settlement path.
assert.deepEqual(S.grades, ['D', 'C', 'B', 'A', 'A+', 'S', 'SS', 'SSS', 'SSR'])
assert.deepEqual(S.odds(100), [45, 25, 15, 8, 4, 2, 0.8, 0.17, 0.03])
assert.deepEqual(
  S.furnaces.map((r) => [r.cost, r.chance, r.win, r.fail]),
  [
    [8, 80, 'A', 'B'],
    [16, 40, 'S', 'A'],
    [40, 10, 'SS', 'A+'],
  ],
)
assert.equal(new Set(['2026-01-05', '2026-01-12', '2026-01-19'].map(S.featured)).size, 3)
assert.equal(S.gearBonus(['A+', 'A+', 'A+', 'S'], {}, 0).set, 3)
assert.equal(S.gearBonus(['A+', 'A+', 'A+', 'S'], {}, 0).rate, 100)
const old4 = {
  schema: 3,
  r: {
    policy: {},
    players: {
      $1: {
        gear: ['E·星·冠'],
        bag: ['E·星·冠', 'D·星·冠', 'A·星·衣'],
        sealed: 'E·星·履',
        fragments: { 'E·履': 2, 'D·履': 4 },
      },
    },
    lots: { one: { item: 'E·星·冠', status: 'open' } },
  },
  users: { 1: { skin: ['E·星·佩'] } },
  exchange: [{ item: 'E·匠·衣' }],
}
upgrade(old4)
upgrade(old4)
assert.equal(old4.r.policy.personal, false)
assert.deepEqual(old4.r.players.$1.bag, ['D·星·冠', 'D·星·冠', 'A·星·衣'])
assert.deepEqual(old4.r.players.$1.fragments, { 'D·履': 6 })
assert.equal(old4.users[1].skin[0], 'D·星·佩')
assert.equal(old4.exchange[0].item, 'D·匠·衣')
assert.equal(old4.r.lots.one.item, 'D·星·冠')
const admin4 = { ...ctx, teacher: true, user: '0', authorizedClasses: ['A'] }
const setPity = (personal) =>
  handle((_, fn) => fn(q), admin4, {
    action: 'v4.manage',
    data: { personal },
    requestId: 'pity' + ++seq,
  })
assert.equal(init().policy.personal, true)
user.streakLow = 59
user.tickets = 20
user.coins = 1000
await setPity(false)
await exec('draw', { pool: 'hero' })
assert.equal(user.streakLow, 59)
await setPity(true)
assert.match((await exec('draw', { pool: 'gear' })).item, /^(SSS|SSR)·/)
assert.equal(user.streakLow, 0)
q.miss = 1199
user.streakLow = 59
assert.match((await exec('draw', { pool: 'hero' })).item, /^SSR·/)
assert.equal(q.miss, 0)
assert.equal(user.streakLow, 0)
user.gear = ['S·匠·冠', 'S·匠·履', 'A+·星·佩', 'A+·星·衣']
user.buffs = { forge: Date.now() + H, box: Date.now() + H }
user.keep = true
user.dust = 10000
assert.equal(bonus(user, Date.now()).dust, 185)
for (const [i, r] of S.furnaces.entries()) {
  for (const g of [r.win, r.fail]) {
    assert.ok(S.refund(g, 185, r.cost) < r.cost)
    user.bag.push(g + '·商·履')
  }
  for (let j = 0; j < 100; j++) {
    const id = 'r4smelt' + i + '_' + j,
      prior = user.dust,
      order = { i, family: '商', slot: '履' }
    const out = await exec('smelt', order, id)
    assert.ok(out.converted && out.net >= 1)
    assert.equal(out.item, (out.ok ? r.win : r.fail) + '·商·履')
    assert.equal(out.dust, S.refund(out.ok ? r.win : r.fail, 185, r.cost))
    assert.deepEqual(await exec('smelt', order, id), out)
    assert.equal(user.dust, prior - out.net)
  }
}
user.dust = 7
await assert.rejects(exec('smelt', recipe))
assert.equal(user.dust, 7)
console.log(
  'PASS R4 nine tiers, E migration, two pools, frozen counters, six outcomes, 300 smelts plus retries',
)
for (const [rate, first] of [
  [100, 450000],
  [180, 449760],
]) {
  assert.equal(serverRoll(rate, first - 1, 0).grade, 'D')
  assert.equal(serverRoll(rate, first, 0).grade, 'C')
}
assert.equal(serverRoll(100, 999699, 0).grade, 'SSS')
assert.equal(serverRoll(100, 999700, 0).grade, 'SSR')
assert.deepEqual(serverRoll(100, 0, 1199, 59, true), { grade: 'SSR', low: 0, miss: 0 })
assert.deepEqual(serverRoll(100, 0, 0, 59, false), { grade: 'D', low: 59, miss: 1 })
assert.deepEqual(serverRoll(100, 0, 1, 59, true), { grade: 'SSS', low: 0, miss: 2 })

const {alchemy} = await import('./server/alchemy.mjs')
const sample = { dust: 100, forge:{ week:'2026-01-05', top:[4] } }
const oldGame = {players:{$1:sample}}
assert.equal(alchemy(oldGame,sample,'2026-01-05').legacy,true)
assert.equal(alchemy(oldGame,sample,'2026-01-12').legacy,false)
for (const wk of ['2026-01-05','2026-01-12','2026-01-19']) {
  const bonus = Math.floor(Date.parse(wk)/604800000)%3
  for(const i of [0,1,2]){
    assert.equal(S.forgeScore(wk,i,true),[8,16,40][i]+(i===bonus?2:0))
    assert.equal(S.forgeScore(wk,i,false),1+(i===bonus?2:0))
  }
}
console.log('PASS Alpha5 R4 recipe scoring, previous week retention, rollover')

firstUser.ex.heroes[1]=4
firstUser.ex.hero=1
act(1,'look',{i:4})
assert.equal(firstUser.ex.look,4)
firstUser.ex.heroes[3]=1
act(1,'hero',{i:3})
assert.throws(()=>act(1,'look',{i:4}))
act(1,'hero',{i:1})
assert.equal(firstUser.ex.look,4)
console.log('PASS fifth costume, hero-specific unlock and restore')
