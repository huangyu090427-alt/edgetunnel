// Server only. Call inside one serialized transaction per realm. Never export realm state.
import '../public/realm.js'
import { alchemy } from './alchemy.mjs'
import { randomInt } from 'node:crypto'
import { auctionTimes, clockCN, scale, promotePurchase as trade } from '../rules40.mjs'
const day = 86400000
const requireThat = (ok, msg = '操作条件不满足') => {
  if (!ok) throw Error(msg)
}
const int = (x, a, b) => {
  requireThat(Number.isSafeInteger(x) && x >= a && x <= b, '数值超出范围')
  return x
}
const id = (x) => {
  requireThat(typeof x === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(x), '编号无效')
  return '$' + x
}
const pick = (a) => a[randomInt(a.length)]
export const parts = ['冠', '衣', '履', '佩'],
  families = ['星', '匠', '商']
export const cards = {
  bless: ['神佑一日', 30],
  lens: ['观星镜', 12],
  forge: ['熔金炉', 15],
  echo: ['回响墨', 12],
  seal: ['通商印', 10],
  clock: ['沙漏', 8],
  brush: ['破阵笔', 8],
  box: ['藏锋匣', 15],
  bond: ['双生契', 12],
  travel: ['逆旅券', 12],
}

const { grades } = ShuRules
const stock = Object.fromEntries(
  grades.map((q) => [q, families.flatMap((f) => parts.map((k) => q + '·' + f + '·' + k))]),
)
const getGrade = (k) => k.split('·')[0]
const checkItem = (k) => typeof k === 'string' && stock[getGrade(k)]?.includes?.(k)

export function init() {
  return {
    players: {},
    lots: {},
    audit: [],
    dedup: {},
    miss: 0,
    treasury: 0,
    policy: { personal: true, paused: false, market: true, fee: 3, lesson: -1, bonusDay: '' },
    members: {},
  }
}
function player(s, u) {
  return (s.players[id(u)] ??= {
    tickets: 0,
    dust: 0,
    bag: [],

    cards: {},
    buffs: {},
    gear: [],
    skills: [],
    coins: 0,
    awards: {},
  })
}
export function bonus(p, t) {
  const on = (c) => p.buffs[c] > t
  return {
    ...ShuRules.gearBonus(p.gear, p.buffs, t),
    target: on('lens') ? p.target : null,
    echo: on('echo'),
  }
}
function receive(p, k, t, smeltCost) {
  const dup = p.bag.includes(k),
    b = bonus(p, t),
    gain = dup ? ShuRules.refund(getGrade(k), b.dust, smeltCost) : 0
  if (dup && !smeltCost && p.buffs.box > t && !p.sealed) {
    p.sealed = k
    p.buffs.box = t
    return { item: k, sealed: true, converted: false, dust: 0 }
  }
  if (dup && !smeltCost && p.keep && !k.startsWith('SSR')) {
    p.bag.push(k)
    return { item: k, kept: true, dust: 0 }
  }
  if (dup) p.dust += gain
  else p.bag.push(k)
  return { item: k, converted: dup, dust: gain }
}
export function serverRoll(rate, roll, miss = 0, low = 0, personal = true) {
  const result = ShuRules.resolveGrade(rate, roll, low, personal, miss >= 1199)
  return { ...result, miss: result.grade === 'SSR' ? 0 : miss + 1 }
}
function draw(s, p, t, hero = false) {
  const ex = (p.ex ??= ShuRules.fresh())
  const spend = hero ? 20 : 10
  const tax = ShuRules.tax(p.spent || 0, spend, s.levy ?? 4)
  requireThat(p.coins >= tax, '通宝不足以缴纳消费税')
  p.coins -= tax
  s.treasury += tax
  p.spent = (p.spent || 0) + spend
  requireThat(!hero || p.tickets >= 2, '角色招募需要两张券')
  requireThat(p.tickets >= 1, '缺少招募券')
  const b = bonus(p, t),
    r = randomInt(1000000)
  const { grade: q, miss, low } = serverRoll(b.rate, r, s.miss, p.streakLow, s.policy.personal)
  p.streakLow = low
  s.miss = miss
  p.tickets--
  let list = stock[q]
  if (b.target && randomInt(2) === 0) list = list.filter((k) => k.endsWith(b.target))
  let reward
  if (hero) {
    p.tickets--
    const h = randomInt(4),
      had = ex.heroes[h] != null
    ex.heroes[h] ??= 0
    const gain = ShuRules.tier[q].stars
    ex.materials += gain
    reward = { item: q + '·' + ShuRules.names[h] + '·角色', hero: h, gain, had }
  } else reward = receive(p, pick(list), t)
  const extra = randomInt(100) < 20 ? pick(Object.keys(cards).slice(0, 6)) : null
  if (extra) p.cards[extra] = (p.cards[extra] || 0) + 1
  return { ...reward, extra, tax }
}
// Input must come from a committed finish record, never from client claims.
export function finishCredit(s, user, record) {
  const p = player(s, user),
    key = id(record.id),
    t = int(record.at, 1, 9e15)
  if (p.awards[key]) return p.awards[key]
  const d = new Date(t + 28800000).toISOString().slice(0, 10)
  if (p.day !== d) {
    p.day = d
    p.runs = 0
    p.review = false
    p.doubled = false
  }
  let tickets = 0,
    dust = 0,
    extraCoins = 0
  if (record.valid >= 4 && p.runs < 4) {
    p.runs++
    tickets = 1
    dust = 3
  }
  if (record.dueCorrect >= 1 && !p.review) {
    p.review = true
    dust += bonus(p, t).echo ? 12 : 6
  }
  if (
    record.type === 'level' &&
    record.pass &&
    record.valid > 0 &&
    s.policy.lesson >= 0 &&
    record.level === s.policy.lesson &&
    s.policy.bonusDay === d &&
    !p.doubled
  ) {
    extraCoins = int(record.baseCoins, 0, 100000)
    p.doubled = true
  }
  p.dust += dust
  p.tickets += tickets
  p.coins += extraCoins
  return (p.awards[key] = { tickets, dust, extraCoins, at: t })
}
export const teacherActions = [
  'moderate',
  'communityAudit',
  'recoverAccount',
  'mergeEmpty',
  'report',
  'ladderReport',
  'config',
  'storage',
  'remove',
  'adopt',
  'v4.policy',
  'v4.audit',
  'v4.manage',
]
export function guard(ctx, action) {
  requireThat(ctx?.user && ctx.realm && ctx.classId, '请重新登录')
  if (teacherActions.includes(action))
    requireThat(ctx.teacher === true && ctx.authorizedClasses?.includes(ctx.classId), '需要本班教师权限')
}
function act(s, ctx, a, d, t) {
  const u = ctx.user,
    p = a === 'v4.settle' ? null : player(s, u),
    c = clockCN(t),
    week = c.weekId
  if (a === 'v4.policy') return { ...s.policy }
  if (a === 'v4.audit') return s.audit.slice(-100)
  if (a === 'v4.manage') {
    const v = s.policy
    for (const k of ['auctionWindow', 'lockJoin'])
      if (k in d) {
        requireThat(typeof d[k] === 'boolean')
        v[k] = d[k]
      }
    if ('auctionMinute' in d && d.auctionMinute !== (v.auctionMinute ?? 1320)) {
      const minute = int(d.auctionMinute, 0, 1410)
      requireThat(minute % 30 === 0, '拍卖时段按半小时设置')
      const window = auctionTimes(v, t)
      v.previousMinute = window.minute
      v.auctionMinute = minute
      const monday = Date.parse(week + 'T00:00:00+08:00')
      v.effectiveAuction = monday + (t >= window.start ? 7 * day : 0)
      if (t < window.start)
        for (const lot of Object.values(s.lots)) {
          if (lot.status === 'open' && lot.week === week) lot.end = auctionTimes(v, t).end
        }
    }
    if ('personal' in d) {
      requireThat(typeof d.personal === 'boolean')

      v.personal = d.personal
    }
    if ('paused' in d) {
      requireThat(typeof d.paused === 'boolean')
      v.paused = d.paused
    }
    if ('market' in d) {
      requireThat(typeof d.market === 'boolean')
      v.market = d.market
    }
    if ('lesson' in d) {
      v.lesson = int(d.lesson, -1, 23)
      v.bonusDay = new Date(t + 28800000).toISOString().slice(0, 10)
    }
    return { ...v }
  }
  if (a === 'v4.me')
    return {
      personal: !!s.policy.personal,
      low: p.streakLow || 0,
      forge: alchemy(s, p, week),
      sealed: p.sealed,
      fragments: p.fragments,
      tickets: p.tickets,
      coins: p.coins,
      dust: p.dust,
      bag: p.bag,
      cards: p.cards,
      skills: p.skills,
      gear: p.gear,
      buffs: p.buffs,

      bonus: bonus(p, t),
      motion:
        s.motion && !s.motion.closed ? { id: s.motion.id, end: s.motion.end, fee: s.motion.fee } : null,
      member: !!s.members[id(u)],
      count: Object.keys(s.members).length,
      week,
    }
  if (a === 'v4.lots')
    return Object.values(s.lots)
      .filter((l) => l.week === week)
      .map((l) => ({
        id: l.id,
        item: l.item,
        min: l.min,
        owner: l.owner,
        fee: l.fee,
        price: l.price,
        start: l.start,
        end: l.end,
        status: l.status,
        bidders: Object.keys(l.bids).length,
        myBid: l.bids[id(u)] || 0,
      }))
  if (a === 'v4.alchemy') return alchemy(s, p, week)
  if (a === 'v4.settle') {
    requireThat(ctx.system === true, '仅服务端可结算')
    return settle(s, t)
  }
  requireThat(!s.policy.paused && !ctx.teacher && ctx.leisure === true, '当前未开放')
  if (a === 'v4.smelt') return alchemy(s, p, week, d, receive, t)
  if (a === 'v4.redeem') {
    const k = d.fragment,
      part = typeof k === 'string' ? k.split('·') : []
    requireThat(
      part.length === 2 &&
        grades.includes(part[0]) &&
        parts.includes(part[1]) &&
        families.includes(d.family) &&
        p.fragments?.[k] >= 3,
      '需要三枚同阶同部位碎片',
    )
    const item = [part[0], d.family, part[1]].join('·')
    p.fragments[k] -= 3
    p.bag.push(item)
    return { item }
  }
  if (a === 'v4.leave') {
    delete s.members[id(u)]
    return { joined: false }
  }
  if (a === 'v4.join') {
    requireThat(!s.electedUntil || t >= s.electedUntil, '改选席位已锁定，周一交接后可加入')
    s.members[id(u)] ??= t
    return { joined: true }
  }
  if (a === 'v4.vote') {
    const m = s.motion
    requireThat(m && m.id === d.motion && t < m.end && m.roll.includes(u) && typeof d.yes === 'boolean')
    m.votes[id(u)] = d.yes
    return { recorded: true }
  }
  if (a === 'v4.equip') {
    const { gear, skills } = d
    requireThat(
      Array.isArray(gear) &&
        gear.length <= 4 &&
        gear.every((k) => p.bag.includes(k)) &&
        new Set(gear.map((k) => k.split('·')[2])).size === gear.length,
    )
    requireThat(
      Array.isArray(skills) &&
        skills.length <= 2 &&
        new Set(skills).size === skills.length &&
        skills.every((k) => Object.hasOwn(cards, k)),
    )
    requireThat(
      Object.keys(p.buffs).every((k) => p.buffs[k] <= t || skills.includes(k)),
      '生效技能不能卸下',
    )
    p.gear = gear
    p.skills = skills
    return bonus(p, t)
  }
  if (a === 'v4.craft') {
    const k = d.card
    requireThat(Object.hasOwn(cards, k) && p.dust >= cards[k][1])
    p.dust -= cards[k][1]
    p.cards[k] = (p.cards[k] || 0) + 1
    return { card: k, count: p.cards[k] }
  }
  if (a === 'v4.use') {
    const k = d.card
    requireThat(p.skills.includes(k) && p.cards[k] > 0 && !(p.buffs[k] > t))
    if (k === 'lens') {
      requireThat(parts.includes(d.slot))
      p.target = d.slot
    }
    if (k === 'clock') {
      const other = p.skills.find((x) => x !== k)
      requireThat(p.buffs[other] > t && p.extended !== p.buffs[other])
      p.buffs[other] += 6 * 3600000
      p.extended = p.buffs[other]
      p.buffs.clock = t + day
    } else p.buffs[k] = t + day
    p.cards[k]--
    return { until: p.buffs[k], bonus: bonus(p, t) }
  }
  if (a === 'v4.convert') {
    requireThat(p.sealed && parts.includes(d.slot) && !p.sealed.endsWith(d.slot))
    const k = getGrade(p.sealed) + '·' + d.slot
    p.fragments ??= {}
    p.fragments[k] = (p.fragments[k] || 0) + 1
    p.sealed = null
    return { fragment: k }
  }
  if (a === 'v4.draw' || a === 'v4.ten') {
    const one = () => draw(s, p, t, d.pool === 'hero')
    return a === 'v4.ten' ? Array.from({ length: 10 }, one) : one()
  }
  if (a === 'v4.bid') {
    const l = s.lots[id(d.lot)],
      v = int(d.amount, 1, 1000000)
    requireThat(
      s.policy.market &&
        l?.status === 'open' &&
        l.week === week &&
        t >= l.start &&
        t < l.end &&
        u !== l.owner &&
        v >= l.min,
    )
    const old = l.bids[id(u)] || 0
    const reserve = Math.ceil((v * (s.levy ?? 4) * 3) / 100)
    l.reserves ??= {}
    l.rates ??= {}
    const extra = reserve - (l.reserves[id(u)] || 0)
    requireThat(p.coins >= v - old + extra, '余额不足，需预留最高消费税')
    p.coins -= extra
    l.reserves[id(u)] = reserve
    l.rates[id(u)] = s.levy ?? 4
    requireThat(v > old && p.coins >= v - old)
    p.coins -= v - old
    l.bids[id(u)] = v
    l.seq[id(u)] = ++l.counter
    return { reserved: v }
  }
  throw Error('未知操作')
}
// Trusted auction scheduler only. Seller inventory is escrowed here.
export function openLot(s, { lot, item, owner = null, min, active = 50 }, now) {
  const c = clockCN(now),
    w = c.weekId,
    key = id(lot)
  requireThat(
    !s.lots[key] &&
      checkItem(item) &&
      Object.values(s.lots).filter((l) => l.week === w).length < scale(active).lots,
  )
  const { start, end } = auctionTimes(s.policy, now)
  requireThat(now < start)
  int(min, 1, 1000000)
  if (owner) {
    requireThat(
      Object.values(s.lots).filter((l) => l.week === w && l.owner).length <
        Math.floor(scale(active).lots / 2),
    )
    const p = player(s, owner)
    requireThat(p.bag.includes(item) && !p.gear.includes(item))
    p.bag.splice(p.bag.indexOf(item), 1)
  }
  s.lots[key] = {
    id: lot,
    item,
    owner,
    min,
    week: w,
    start,
    end,
    fee: Math.max(2, s.policy.fee - (owner ? bonus(player(s, owner), now).discount : 0)),
    bids: {},
    seq: {},
    counter: 0,
    status: 'open',
  }
}
export function settle(s, t) {
  const result = []
  for (const l of Object.values(s.lots)) {
    if (l.status !== 'open' || t < l.end) continue
    const bids = Object.entries(l.bids).sort(([a, x], [b, y]) => y - x || l.seq[a] - l.seq[b])
    const price = bids.length
      ? Math.min(bids[0][1], Math.max(l.min, (bids[1]?.[1] ?? l.min - 1) + 1))
      : 0
    for (const [k, v] of bids) s.players[k].coins += v + (l.reserves?.[k] || 0)
    if (price) {
      const p = s.players[bids[0][0]]
      l.tax = l.reserves ? ShuRules.tax(p.spent || 0, price, l.rates[bids[0][0]]) : 0
      p.coins -= price + l.tax
      p.spent = (p.spent || 0) + price
      s.treasury += l.tax
      const pay = trade(price, l.fee)
      s.treasury += pay.treasuryCredit
      if (l.owner) player(s, l.owner).coins += pay.sellerCredit
      p.bag.push(l.item)
      l.winner = bids[0][0].slice(1)
    } else if (l.owner) player(s, l.owner).bag.push(l.item)
    l.status = 'closed'
    l.price = price
    result.push({ lot: l.id, price, winner: l.winner })
  }
  return result
}
// transact must commit only on success. Construct ctx from server session.
export async function handle(transact, ctx, { action, data = {}, requestId }) {
  guard(ctx, action)
  requireThat(typeof action === 'string' && action.startsWith('v4.'))
  return transact(ctx.realm, async (s) => {
    const now = Date.now(),
      read = ['v4.me', 'v4.policy', 'v4.audit', 'v4.alchemy', 'v4.lots'].includes(action)
    const key = read ? '' : id(ctx.user) + ':' + id(requestId)
    if (!read && s.dedup[key]) {
      const hit = s.dedup[key]
      requireThat(hit.action === action, '请求编号重复')
      return hit.out
    }
    const out = structuredClone(act(s, ctx, action, data, now))
    if (!read) {
      s.dedup[key] = { action, out, at: now }
      s.audit.push({ at: now, user: ctx.user, action, requestId })
      if (s.audit.length > 500) s.audit.shift()
    }
    return out
  })
}

// Called only after validating the speaker's term on the host.
export function openMotion(s, motion, fee, now) {
  requireThat(!s.motion || s.motion.closed)
  id(motion)
  int(fee, 2, 5)
  const roll = Object.keys(s.members).map((k) => k.slice(1))
  requireThat(roll.length >= 5)
  s.motion = { id: motion, roll, fee, end: now + day, votes: {}, closed: false }
}
export function closeMotion(s, now) {
  const m = s.motion
  if (!m || m.closed || now < m.end) return
  const votes = Object.values(m.votes),
    yes = votes.filter(Boolean).length
  m.adopted = votes.length >= Math.ceil(m.roll.length / 3) && yes > votes.length / 2
  if (m.adopted) s.policy.fee = m.fee
  m.closed = true
  return { adopted: m.adopted, yes, total: votes.length }
}

export { player as ensurePlayer }
