import { fresh } from './server/legacy.mjs'
import assert from 'node:assert/strict'
import './public/realm.js'
import './public/campaign.js'
import './public/bazaar.js'
import './public/rank.js'
import './public/manor.js'
import './public/heritage.js'
import './public/companions.js'
import './public/tailor.js'
const S = ShuRules,
  V = Voyage
const q = { gear: [], dust: 0 },
  p = { wrong: {}, side: [{ xp: 0 }, { xp: 0 }], estate: { days: 14, pet: 0, love: [0] } }
let x = S.fresh()
const act = (a, d = {}) => V.act(a, d, x, q, p, 1, () => {})
for (let hero = 0; hero < 4; hero++) {
  x.hero = hero
  x.heroes[hero] = 0
  x.materials = 1
  assert.throws(() => act('star'))
  x.materials = 27
  for (let level = 0; level < 6; level++) {
    act('star', { hero, level })
    assert.throws(() => act('star', { hero, level }))
  }
  assert.equal(x.materials, 0)
  assert.throws(() => act('star'))
  const names = new Set()
  for (x.today = 1; x.today <= 4; x.today++) {
    V.study(x, q, {}, () => {})
    x.lastPath.forEach((k) => names.add(k))
  }
  assert.equal(names.size, 6)
}
x = { ...S.fresh(), bond: 21, dye: true, bag: { 青龙: 1, 灵果: 6 } }
V.init(x)
act('pet', { item: '青龙' })
assert.equal(x.bond, 0)
assert(x.dye)
act('feed', { bond: 0 })
assert.throws(() => act('feed', { bond: 0 }))
x = structuredClone(x)
act('pet', { item: '兔' })
assert.equal(x.bond, 21)
for (let j = 0; j < 4; j++) assert.match(act('feed'), /战力 \+0/)
assert.throws(() => act('feed'))
assert.equal(x.bag.灵果, 1)
act('pet', { item: '青龙' })
assert.equal(x.bond, 1)
act('feed')
assert.throws(() => act('feed'))
assert.equal(x.bag.灵果, 0)
assert.equal(V.init(S.fresh()).bond, 0)
console.log(
  'PASS 24 path triggers, duplicate and max guards, pet migration, power cap, independent saves',
)
x = S.fresh()
V.setup(x, p, q)
const cmd = (a, d = {}) => V.apply(a, d, x, q, p, 1, () => {})
assert.throws(() => cmd('meet', { hero: 4 }))
x.journeyRounds = 10
for (let hero = 4; hero < 8; hero++) {
  cmd('meet', { hero })
  assert.throws(() => cmd('meet', { hero }))
  x.hero = hero
  assert.throws(() => cmd('style', { hero, set: [0, 0, 1, 1], slot: 0 }))
  cmd('style', { hero, set: [1, -1, 1, -1], slot: 0 })
  x.heroes[hero] = 4
  cmd('style', { hero, set: [0, 2, 1, 0], slot: 1 })
  cmd('unstyle', { hero })
  assert(!x.styles[hero])
  assert.equal(x.wardrobes[hero][1][0], 0)
}
assert.equal(V.paths.flat().length, 48)
console.log('PASS quest locks and wardrobe ownership, eight paths')
x = { ...S.fresh(), day: 'day8', bag: Object.fromEntries(S.beasts.map((k) => [k, 1])) }
V.setup(x, p, q)
for (const pet of S.beasts) {
  cmd('pet', { item: pet })
  const a = Familiars.active(x)
  assert.throws(() => cmd('evolve', { stage: 0, pet }))
  a.bond = 6
  a.xp = 18
  for (let stage = 0; stage < 3; stage++) cmd('evolve', { stage, pet })
  assert.throws(() => cmd('evolve', { stage: 3, pet }))
  x.day = pet
  cmd('petSkill', { pet })
  assert.throws(() => cmd('petSkill', { pet }))
}
x.day = 'next-day'
x.permits = 20
assert.throws(() => cmd('petSkill', { pet: '独角兽' }), /已达上限/)
x.permits = 19
cmd('petSkill', { pet: '独角兽' })
assert.equal(x.permits, 20)
console.log('PASS 18 pet evolutions, skill cooldowns and bounds')
x = { ...S.fresh(), day: 'day9', permits: 7 }
V.setup(x, p, q)
for (let i = 0; i < 7; i++) {
  cmd('dig', { i })
  assert.throws(() => cmd('dig', { i }))
  for (let j = 0; j < 3; j++) cmd('fragment', { i, j })
  for (let j = 0; j < 3; j++) cmd('assemble', { i, j: (i + j) % 3 })
  const choice = Heritage.sites[i][6]
  cmd('identify', { i, choice: (choice + 1) % 3 })
  assert.throws(() => cmd('restore9', { i }))
  cmd('review9', { i, choice })
  cmd('identify', { i, choice })
  cmd('restore9', { i })
  assert.throws(() => cmd('restore9', { i }))
  cmd('mount9', { i, slot: i % 3 })
}
assert.equal(x.revisit.length, 0)
assert.equal(x.permits, 0)
cmd('income9')
assert.throws(() => cmd('income9'))
console.log('PASS seven museum routes, wrong answer recovery, mounting and one settlement')
x = { ...S.fresh(), day: 'day10', ap: 20 }
V.setup(x, p, q)
const layout = x.land.maps[0].map((a) => a.slice())
const saveMap = (map) => cmd('layout', { map, rev: 0, city: 0 })
layout[0][0] = 3
assert.throws(() => saveMap(layout))
layout[0][0] = 30
assert.throws(() => saveMap(layout))
layout[0][0] = 2
saveMap(layout)
assert.throws(() => saveMap(layout))
assert.equal(x.land.maps[1][0][0], 18)
for (let i = 0; i < 6; i++) {
  cmd('gather', { i })
  cmd('process', { i })
  cmd(i < 4 ? 'deliver' : 'useGood', { i })
  assert.throws(() => cmd('deliver', { i }))
}
assert.equal(
  x.land.stock.reduce((a, b) => a + b),
  0,
)
const dest = S.fresh()
V.setup(dest, p, q)
const water = () =>
  V.apply('garden', { op: '浇水', to: 2 }, x, q, p, 1, () => {}, { target: dest, u: { n: 1 } })
water()
assert.throws(water)
assert.equal(dest.land.stock[2], 1)
console.log('PASS isometric layout, stale write guards, six supply chains, two users')
import { ballot, publicQuiz, position, grade, matchQueue } from './server/ranked.mjs'
const term = S.fresh(),
  wallet = { dust: 0 },
  player = { mail: [] }
Object.assign(term, { season: 39, claims: [5, 30], games: 4 })
Season.rollover(term, wallet, player, '2026-02-02')
assert.deepEqual(term.claims, [3, 14])
assert.equal(term.season, 28)
term.games = 1
term.rating = 1450
Season.rollover(term, wallet, player, '2026-02-09')
Season.rollover(term, wallet, player, '2026-02-09')
assert.equal(wallet.dust, 8)
assert.equal(term.season, 0)
assert.equal(term.rating, 1000)
const questions = [{ ask: '假题', opts: ['乙', '甲', '丙', '丁'], ans: '甲' }]
const m = { questions, maps: ballot(questions, [1, 2], true) }
const left = publicQuiz(m, 1)[0],
  right = publicQuiz(m, 2)[0]
assert.notDeepEqual(left.opts, right.opts)
assert.equal(grade(m, 1, [left.ids[1]]), 1)
assert.equal(grade(m, 2, [right.ids[right.opts.indexOf('甲')]]), 1)
assert.equal(position(m, 1, 0, right.ids[0]), -1)
assert.equal(position(m, 1, 0, 0), -1)
const lobby = {
  waiting: [1, 2].map((n) => ({ n, start: 1, end: 60001, modern: true })),
  users: { 1: { rating: 800, p: fresh('甲') }, 2: { rating: 1560, p: fresh('乙') } },
  live: {},
  seq: 0,
}
matchQueue(lobby, 1, (_, u) => u)
assert.equal(lobby.waiting.length, 2)
matchQueue(lobby, 41000, (_, u) => u)
assert.equal(lobby.waiting.length, 0)
console.log('PASS weekly conversion and rewards once, stable option IDs, widening match')
