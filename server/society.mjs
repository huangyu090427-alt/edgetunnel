import '../public/realm.js'
import { matchQueue, publicQuiz, position, grade } from './ranked.mjs'
import '../public/campaign.js'
import '../public/bazaar.js'
import '../public/rank.js'
import '../public/manor.js'
import '../public/heritage.js'
import '../public/companions.js'
import '../public/tailor.js'
import { randomBytes, scryptSync, timingSafeEqual, randomInt } from 'node:crypto'
import { check, day, prize, makeRun } from './legacy.mjs'
import { ensurePlayer } from './core.mjs'
import { sale, trace } from './accounts.mjs'
import { auctionTimes, clockCN, taxIncrement, promotePurchase } from '../rules40.mjs'
const S = ShuRules,
  D = 86400000,
  Q = (s, u) => ensurePlayer(s.r, String(u.n)),
  X = (s, u) => (Q(s, u).ex ??= S.fresh())
const amount = (v, max = 100000) => {
  check(Number.isSafeInteger(v) && v > 0 && v <= max, '数额无效')
  return v
}
function pay(u, v, why) {
  check(Number.isSafeInteger(v) && u.p.side[0].cash + v >= 0, '通宝不足')
  prize(u.p, 0, v, why)
}
export function broadcast(s, msg) {
  ;(s.news ??= []).unshift(msg)
  s.news.splice(15)
}
function code(pass, salt) {
  check(typeof pass === 'string' && pass.length >= 8 && pass.length <= 80, '口令需 8 到 80 字符')
  return scryptSync(pass, salt, 32)
}
export function recoverLogin(s, d) {
  const u = s.users[d.number],
    pw = u?.pw
  const computed = code(d.pass, pw?.salt || 'unregistered')
  check(pw && timingSafeEqual(computed, Buffer.from(pw.digest, 'hex')), '学号或口令不正确')
  return u.n
}
function daily(s, u, t) {
  const p = Q(s, u),
    x = X(s, u)
  Voyage.setup(x, u.p, p)
  x.holdings ??= [0, 0, 0]
  if (x.lost?.until <= t) delete x.lost
  if (x.loan?.until <= t) delete x.loan
  if (p.spendWeek !== u.week) {
    p.spent = 0
    p.spendWeek = u.week
    x.weekBought = {}
    x.reactions = []
    x.maintain = false
    x.safe = false
    x.borrowed = false
    x.contest = false
  }
  if (x.day !== day(t)) {
    x.day = day(t)
    x.today = 0
    x.raided = false
    x.daily = false
    x.mission = false
    x.buy = {}
    x.given = []
    x.rivals = {}
  }
  Season.rollover(x, p, u, clockCN(t).weekId)
}
export function learn(s, u, t) {
  const x = X(s, u),
    q = Q(s, u)
  if (x.today >= 4) return
  x.today++
  x.season = Math.min(28, x.season + 1)
  if (x.debt > 0) {
    const v = Math.min(x.debt, u.p.side[0].cash, 5)
    pay(u, -v, '预支还款')
    x.debt -= v
  }
  if (x.maintain) pay(u, 2, '养护参观收入')
  Voyage.study(x, q, u, (v, w) => pay(u, v, w))
  const more = x.heroes[x.hero] >= 3 ? 1 : 0
  if (x.hero === 0) pay(u, 2 + more, '沈砚 · 临卷')
  if (x.hero === 1) q.dust += 1 + more
  if (x.hero === 2) u.fiber = (u.fiber || 0) + 1 + more
  if (s.policies.includes('书院')) pay(u, 3, '书院助学')
}
import { logRatings } from './ladder.mjs'
function finishLive(s, m, t) {
  if (m.over) return
  m.over = true
  const [a, b] = m.ids.map((i) => s.users[i]),
    left = m.submit[a.n],
    right = m.submit[b.n]
  if ((m.week && m.week !== clockCN(t).weekId) || (!left && !right)) {
    m.result = 0
    m.rated = false
    return
  }
  const gap = !left ? -1 : !right ? 1 : left.score - right.score || right.ms - left.ms
  const winner = gap > 0 ? a : gap < 0 ? b : null
  if (winner && X(s, winner === a ? b : a).rating >= 1200)
    broadcast(s, winner.p.name + ' 战胜了天梯强者')
  const changes = []
  const rated = !!(left || right) && (X(s, a).rivals?.[b.n] || 0) < 3 && (X(s, b).rivals?.[a.n] || 0) < 3
  m.rated = rated
  m.promoted = {}
  for (const u of [a, b]) {
    const x = X(s, u),
      delta = !rated || !winner ? 0 : winner === u ? 20 : -12
    const previous = x.rating
    x.rating = Math.max(0, x.rating + delta)
    changes.push({ n: u.n, previous, rating: x.rating })
    if (!rated) {
      u.mail.unshift('天梯 · 同对手日上限，本局不计分')
      continue
    }
    x.games = (x.games || 0) + 1
    const peers = (x.rivals ??= {}),
      id = u === a ? b.n : a.n
    peers[id] = (peers[id] || 0) + 1
    if (Season.index(x.rating) > Season.index(previous)) m.promoted[u.n] = Season.title(x.rating)
    x.chain = delta > 0 ? (x.chain || 0) + 1 : 0
    x.best = Math.max(x.best, x.chain)
    if (delta > 0) x.wins = (x.wins || 0) + 1
    u.mail.unshift(
      '天梯 · ' + (delta > 0 ? '胜利 +20' : delta < 0 ? '惜败 −12' : '平局') + '　当前 ' + x.rating,
    )
  }
  if (rated) logRatings(s, t, changes)
  m.result = winner?.n || 0
}
function status(s, u, t) {
  const m = s.live[u.n]
  if (!m) return { state: s.waiting?.some((a) => a.n === u.n) ? 'waiting' : 'idle' }
  const other = m.ids.find((i) => i !== u.n),
    peer = s.users[other]
  if (!m.over && m.ready && !m.at)
    return {
      state: 'ready',
      id: m.id,
      ready: !!m.ready[u.n],
      opponent: peer.p.name,
      remaining: m.end - t,
    }
  return {
    saved: m.saved?.[u.n] || [],
    state: m.over ? 'done' : m.submit[u.n] ? 'sent' : 'playing',
    id: m.id,
    opponent: peer.p.name,
    emote: m.emote[other],
    winner: m.result,
    rated: m.rated,
    promoted: m.promoted?.[u.n],
    score: m.submit[u.n]?.score,
    otherScore: m.over ? m.submit[other]?.score : null,
    remaining: Math.max(0, m.end - t),
    questions: m.over || m.submit[u.n] ? [] : publicQuiz(m, u.n),
  }
}
export function tick(s, users, t) {
  s.quotes ??= [32, 45, 60]
  s.chart ??= []
  if (s.quoteDay !== day(t)) {
    s.quotes = s.quotes.map((v) => Math.min(110, Math.max(10, v + randomInt(-5, 6))))
    s.chart.push({ date: day(t), prices: s.quotes })
    s.chart = s.chart.slice(-7)
    s.quoteDay = day(t)
  }
  s.news ??= []
  s.live ??= {}
  s.exchange ??= []
  s.policies ??= []
  s.projects ??= []
  s.reservations ??= []
  s.auditCases ??= []
  s.r.levy ??= 4
  for (const u of users) daily(s, u, t)
  matchQueue(s, t, X)
  for (const m of Object.values(s.live))
    if (!m.over && !s.live[m.ids[0]]?.over && (m.end <= t || (m.week && m.week !== clockCN(t).weekId))) {
      finishLive(s, m, t)
      for (const n of m.ids) s.live[n] = m
    }
  const w = clockCN(t).weekId,
    base = Date.parse(w + 'T00:00:00+08:00')
  if (s.budgetWeek !== w) {
    if (s.seatClosed !== s.budgetWeek)
      for (const seat of s.reservations) pay(s.users[seat.n], seat.price, '跨周退回展示席')
    s.bill = null
    s.budgetWeek = w
    s.reservations = []
    s.seats = []
    for (const v of users) v.stand = false
    s.policies = []
    s.projects = []
    s.r.levy = 4
    s.privileges = {}
  }
  if (t >= auctionTimes(s.r.policy, t).live && s.seatClosed !== w) {
    s.seatClosed = w
    s.seats = s.reservations
      .sort((a, b) => b.price - a.price || a.at - b.at)
      .slice(0, 6)
      .map((x) => x.n)
    for (const x of s.reservations) {
      const u = s.users[x.n]
      if (s.seats.includes(x.n)) {
        trace(s, t, '展示席位 · №' + x.n, x.price)
        s.r.treasury += x.price
        u.stand = true
        u.mail.unshift('拍卖展示席竞得 · ' + x.price)
      } else pay(u, x.price, '展示席退回')
    }
  }
  const roll = s.revote
  if (roll && t >= roll.end) {
    const strength = (v) => S.stats(v.p, Q(s, v), X(s, v), t).power
    const members = s.r.members
    const pool = users
      .filter((u) => members['$' + u.n])
      .sort((a, b) => strength(b) - strength(a) || members['$' + a.n] - members['$' + b.n] || a.n - b.n)
    if (pool.length >= 5 && t < (roll.transition ?? Infinity)) {
      const elected = pool.slice(0, Math.max(5, Math.ceil((2 * pool.length) / 3)))
      s.r.members = Object.fromEntries(elected.map((u) => ['$' + u.n, members['$' + u.n]]))
      s.pm = elected[0].n
      s.r.electedUntil = roll.transition ?? base + 20 * 3600000 + (t >= base + 20 * 3600000 ? 7 * D : 0)
      for (const u of pool)
        u.mail.unshift('改选结束 · ' + (elected.includes(u) ? '当选议员' : '本轮未获席位'))
      trace(s, t, '战力改选 · ' + pool.length + ' 名参选，' + elected.length + ' 席，首相 №' + s.pm)
    } else {
      s.pm = 0
      trace(s, t, pool.length < 5 ? '不足五名登记人 · 维持看守政府' : '改选截止 · 转入周一例行交接')
    }
    s.revote = null
  }
  if (s.bill && t >= s.bill.end) {
    const b = s.bill,
      v = Object.values(b.votes)
    if (v.length >= Math.ceil(b.roll.length / 3) && v.filter(Boolean).length > v.length / 2) {
      if (b.kind === '税制') {
        s.r.levy = b.rate
        s.rates = b.rates
        s.salary = b.salary
      } else if (s.r.treasury >= b.cost) {
        s.r.treasury -= b.cost
        s.policies.push(b.kind)
        if (b.kind === '济困') for (const n of b.people) pay(s.users[n], 15, '议会济困')
      }
      if (b.kind === '税制' || s.policies.includes(b.kind)) broadcast(s, '议会表决通过 · ' + b.kind)
    }
    trace(
      s,
      t,
      '表决结束 · ' +
        b.kind +
        ' · 赞成 ' +
        v.filter(Boolean).length +
        ' / 出席 ' +
        v.length +
        ' · 应到 ' +
        b.roll.length,
    )
    s.bill = null
  }
  for (const c of s.auditCases)
    if (!c.closed && c.end <= t) {
      const file = s.gifts.find((g) => g.id === c.gift)
      if (file?.conflict && !file.closed) {
        file.sign = c.sign
        file.review = t
      }
      c.closed = true
    }
}
export function view(s, u, users, t, o) {
  const x = X(s, u),
    q = Q(s, u)
  o.ex = { ...x, stats: S.stats(u.p, q, x, t), hasPass: !!u.pw }
  o.hours = auctionTimes(s.r.policy, t)
  o.deals = (s.deals || []).slice(0, 100)
  o.book = s.books?.[u.week]
  o.minutes = (s.minutes || []).slice(0, 25)
  o.marketFee = Math.max(2, s.r.policy.fee - (s.policies.includes('通商') ? 1 : 0))
  o.chart = s.chart
  o.quotes = s.quotes
  o.news = s.news
  o.exchange = s.exchange
  o.keep = !!q.keep
  o.spent = q.spent || 0
  o.levy = s.r.levy
  o.policies = s.policies
  o.bill = s.bill && {
    kind: s.bill.kind,
    rate: s.bill.rate,
    salary: s.bill.salary,
    rates: s.bill.rates,
    end: s.bill.end,
    eligible: s.bill.roll.includes(u.n),
    voted: Object.hasOwn(s.bill.votes, u.n),
  }
  o.seat = s.reservations.find((a) => a.n === u.n)?.price || 0
  o.seats = s.seats
  o.seatClosed = s.seatClosed === u.week
  o.revote = s.revote?.end
  o.cases = s.auditCases.filter((c) => !c.closed)
  if (s.r.players['$' + u.n] && x.corrupt)
    o.knowledge = users
      .filter((v) => (X(s, v).corrupt || 0) < x.corrupt)
      .map((v) => [v.n, !!X(s, v).corrupt])
  for (const v of o.citizens) {
    const a = s.users[v.n],
      y = X(s, a),
      z = Q(s, a)
    Object.assign(v, {
      ...Object.assign({}, ...Voyage.modules.map((m) => m.profile?.(y, a.p, z))),
      decor: y.decor,
      gear: z.gear,
      characterId: y.hero,
      layered: a.layered,
      rating: y.rating,
      hero: y.hero,
      outfit: y.look,
      petName: y.pet,
      petDye: !!y.dye,
      studio: a.studio,
      avatar: y.avatar,
      likes: y.likes,
      favor: y.favor,
      art: a.p.estate.display,
      contest: !!y.contest && !y.safe,
      restored: a.p.estate.restored.filter((i) => y.lost?.i !== i),
      level: a.p.estate.level,
      best: y.best,
    })
    if (!o.hidden) v.power = S.stats(a.p, z, y, t).power
    else
      for (const k of ['power', 'knowledge', 'rating', 'points', 'fair', 'best', 'streak']) delete v[k]
  }
}
export function action(s, u, users, t, a, d, text) {
  const x = X(s, u),
    q = Q(s, u),
    n = u.n,
    other = users.find((v) => v.n === d.to && v !== u),
    target = other && X(s, other),
    k = d.item
  if (Voyage.commands.includes(a))
    return {
      message: Voyage.apply(a, d, x, q, u.p, t, (v, w) => pay(u, v, w), {
        s,
        u,
        users,
        other,
        target,
        text,
      }),
    }
  const take = (item) => {
    check(x.bag[item] > 0, '请先购买道具')
    x.bag[item]--
  }
  const own = Object.hasOwn(S.goods, k)
  if (a === 'stock') {
    const i = d.i
    check([0, 1, 2].includes(i) && typeof d.buy === 'boolean')
    const price = s.quotes[i],
      holding = x.holdings[i]
    if (d.buy) {
      check(holding < 10, '每种最多持有十股')
      pay(u, -price, '购入商股')
      x.holdings[i]++
    } else {
      check(holding > 0)
      x.holdings[i]--
      const gain = price - 1,
        tax = taxIncrement(u.income || 0, gain, s.rates)
      pay(u, gain - tax, '出售商股')
      u.income = (u.income || 0) + gain
      s.r.treasury += 1 + tax
    }
    return
  }
  if (a === 'advance') {
    check(!x.debt && x.today >= 1 && !x.borrowed, '每周可预支一次，须先完成有效练习并结清欠款')
    x.borrowed = true
    x.debt = 50
    pay(u, 50, '钱庄预支')
    return
  }
  if (a === 'repay') {
    check(x.debt > 0)
    const v = Math.min(x.debt, u.p.side[0].cash)
    check(v > 0)
    pay(u, -v, '归还预支')
    x.debt -= v
    return
  }
  if (a === 'defend') {
    check(!x.safe)
    pay(u, -10, '展馆安保')
    x.safe = true
    s.r.treasury += 10
    return
  }
  if (a === 'open') {
    check(u.p.estate.restored.length && !x.safe)
    x.contest = !x.contest
    return
  }
  if (a === 'raid') {
    check(
      target &&
        x.contest &&
        target.contest &&
        !x.safe &&
        !target.safe &&
        !x.raided &&
        !target.lost &&
        other.p.estate.restored.length,
      '双方须开放挑战，且展馆未受保护',
    )
    const i = other.p.estate.restored[0]
    x.raided = true
    target.lost = { i, by: n, until: t + 3600000 }
    x.loan = { i, from: other.n, until: t + 3600000 }
    other.mail.unshift('№' + n + ' 取走了展品 ' + (i + 1) + '，一小时后归还。所有权不变。')
    return
  }
  if (a === 'pass') {
    if (u.pw)
      check(timingSafeEqual(code(d.old, u.pw.salt), Buffer.from(u.pw.digest, 'hex')), '原口令错误')
    const salt = randomBytes(16).toString('hex')
    u.pw = { salt, digest: code(d.pass, salt).toString('hex') }
    return
  }
  if (a === 'avatar') {
    check(
      typeof d.png === 'string' && /^data:image\/png;base64,[\w+/=]{1,65000}$/.test(d.png),
      '请使用 PNG 小图',
    )
    const bytes = Buffer.from(d.png.split(',')[1], 'base64')
    check(
      bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' &&
        bytes.readUInt32BE(16) === 80 &&
        bytes.readUInt32BE(20) === 80,
    )
    x.avatar = d.png
    return
  }
  if (a === 'daily') {
    check(!x.daily)
    x.daily = true
    pay(u, 10, '签到')
    q.dust += 3
    return
  }
  if (a === 'mission') {
    check(x.today >= 2 && !x.mission)
    x.mission = true
    q.tickets++
    pay(u, 20, '日课')
    return
  }
  if (a === 'season') {
    check(Season.steps.includes(d.i) && x.season >= d.i && !x.claims.includes(d.i))
    x.claims.push(d.i)
    q.tickets += 2
    x.materials += 3
    return
  }
  if (a === 'decorate') {
    const cost = ['裙摆', '耳饰', '团扇'].includes(k) ? '可选配饰券' : k
    check(
      ['染料', '星系染料', '匠系染料', '商系染料', '展柜饰品', '裙摆', '耳饰', '团扇'].includes(k) &&
        u.goods?.[cost] > 0 &&
        !x.decor?.includes(k),
      '未持有或已使用',
    )
    if (k !== '展柜饰品') u.layered = true
    u.goods[cost]--
    ;(x.decor ??= []).push(k)
    if (u.studio && k !== '展柜饰品') u.studio[{ 裙摆: 1, 耳饰: 2, 团扇: 3 }[k] || 4] = 1
    if (k === '展柜饰品') u.hasCabinet = true
    return
  }
  if (a === 'hero') {
    check(Number.isInteger(d.i) && x.heroes[d.i] != null)
    ;(u.outfits5 ??= {})[x.hero] = { look: u.look, studio: u.studio, layered: u.layered, outfit: x.look }
    x.hero = d.i
    const style = u.outfits5[x.hero]
    u.look = style?.look
    u.studio = style?.studio
    u.layered = style?.layered ?? x.hero === 1
    x.look = style?.outfit ?? 1
    return
  }
  if (a === 'look') {
    check(x.hero < 4)
    delete x.styles[x.hero]
    check(Number.isInteger(d.i) && d.i >= 0 && d.i < 5)
    if (d.i === 4) check(x.heroes[x.hero] >= 4, '当前角色达到四星后可穿戴专属礼服')
    if (!x.skins.includes(d.i)) {
      check(x.heroes[x.hero] >= d.i, '突破对应星级后可解锁')
      x.skins.push(d.i)
    }
    u.layered = false
    x.look = d.i
    return
  }
  if (a === 'keep') {
    q.keep = !q.keep
    return
  }
  if (a === 'shop') {
    check(own)
    const cap = k === '传音符' ? 1 : 5
    check((x.buy[k] || 0) < cap, '已达今日限购')
    pay(u, -S.goods[k], '商会 · ' + k)
    x.buy[k] = (x.buy[k] || 0) + 1
    x.bag[k] = (x.bag[k] || 0) + 1
    return
  }
  if (a === 'like') {
    check(target && [0, 1, 2].includes(d.i))
    const key = d.to + '-' + d.i
    check(!x.given.includes(key), '今天已经赞过了')
    x.given.push(key)
    target.likes[d.i]++
    return
  }
  if (a === 'send') {
    check(target && ['鲜花', '鸡蛋', '草鞋'].includes(k))
    check(!x.given.includes('gift' + d.to), '今天已互动')
    take(k)
    x.given.push('gift' + d.to)
    target.favor = Math.max(-10, Math.min(100, target.favor + (k === '鲜花' ? 2 : -1)))
    other.mail.unshift(u.p.name + ' 送来' + k)
    return
  }
  if (a === 'broadcast') {
    take('传音符')
    const msg = '№' + u.n + ' ' + u.p.name + ' · ' + text(d.text, 60)
    broadcast(s, msg)
    ;(s.speakers ??= {})[msg] = u.n
    for (const old of Object.keys(s.speakers)) if (!s.news.includes(old)) delete s.speakers[old]
    return
  }
  if (a === 'list') {
    check(
      s.r.policy.market &&
        s.exchange.filter((z) => z.n === n).length + s.listings.filter((z) => z.owner === n).length <
          (s.limit || 3),
      '市场未开放或已达挂牌上限',
    )
    const gear = q.bag.includes(k)
    if (gear) {
      check(!k.startsWith('SSR') && !q.gear.includes(k), 'SSR 或已穿戴装备不可挂牌')
      q.bag.splice(q.bag.indexOf(k), 1)
      u.skin = u.skin?.filter((z) => z !== k)
    } else {
      check(own && x.pet !== k && x.showPet !== k, '出战或展示中的灵宠不可挂牌')
      take(k)
    }
    s.exchange.push({
      id: ++s.seq,
      n,
      item: k,
      gear,
      price: amount(d.price),
      fee: Math.max(2, s.r.policy.fee - (s.policies.includes('通商') ? 1 : 0)),
    })
    return
  }
  if (a === 'trade') {
    const row = s.exchange.find((z) => z.id === d.id)
    check(row, '物品已下架')
    if (row.n !== n) {
      check(s.r.policy.market)
      const seller = s.users[row.n],
        net = promotePurchase(row.price, row.fee)
      const tax = taxIncrement(seller.income || 0, net.sellerCredit, s.rates)
      pay(u, -row.price, '交易行买入')
      pay(seller, net.sellerCredit - tax, '交易行卖出')
      seller.income = (seller.income || 0) + net.sellerCredit
      s.r.treasury += net.treasuryCredit + tax
      sale(s, t, '交易行', row.item, row.price, net.treasuryCredit, u.n, seller.n)
      seller.mail.unshift(row.item + ' 成交，到账 ' + (net.sellerCredit - tax))
    }
    if (row.gear) q.bag.push(row.item)
    else x.bag[row.item] = (x.bag[row.item] || 0) + 1
    s.exchange.splice(s.exchange.indexOf(row), 1)
    return
  }
  if (a === 'seat') {
    check(s.seatClosed !== u.week, '预拍截止')
    const price = amount(d.price),
      old = s.reservations.find((v) => v.n === n)
    check(price > (old?.price || 0))
    pay(u, (old?.price || 0) - price, '预拍席位')
    if (old) Object.assign(old, { price, at: t })
    else s.reservations.push({ n, price, at: t })
    return
  }
  if (a === 'status') return { match: status(s, u, t) }
  if (a === 'cancel') {
    s.waiting = s.waiting.filter((v) => v.n !== n)
    return
  }
  if (a === 'queue') {
    check(!s.live[n] || s.live[n].over, '请完成本局')
    check(!d.to || target, '请选择同班对手')
    delete s.live[n]
    if (!s.waiting.some((v) => v.n === n)) {
      s.waiting.push({
        n,
        to: d.to || null,
        modern: d.protocol === 2,
        start: t,
        end: t + 60000,
        week: clockCN(t).weekId,
      })
      if (other) other.mail.unshift('№' + n + ' 邀请你参加天梯挑战，请在一分钟内进入排位并匹配。')
    }
    matchQueue(s, t, X)
    return { match: status(s, u, t) }
  }
  if (a === 'ready' || a === 'pick') {
    const m = s.live[n]
    check(m && !m.over && m.id === d.id && m.end > t)
    if (a === 'ready') {
      check(!m.at && m.ready)
      m.ready[n] = true
      if (m.ids.every((i) => m.ready[i])) {
        m.at = t
        m.end = t + 120000
      }
    } else {
      const saved = ((m.saved ??= {})[n] ??= [])
      check(m.at && !m.submit[n] && saved.length === d.index && position(m, n, d.index, d.j) >= 0)
      saved.push(d.j)
    }
    for (const i of m.ids) s.live[i] = m
    return { match: status(s, u, t) }
  }
  if (a === 'answer' || a === 'emote') {
    const m = s.live[n]
    check(m && m.at && !m.over && m.id === d.id && t < m.end)
    if (a === 'emote') {
      check(['摸头', '加油', '佩服'].includes(k))
      m.emote[n] = k
    } else {
      check(
        !m.submit[n] &&
          Array.isArray(d.answers) &&
          (m.saved?.[n] || []).every((v, i) => v === d.answers[i]) &&
          d.answers.length === m.questions.length &&
          d.answers.every((v, i) => position(m, n, i, v) >= 0),
      )
      m.submit[n] = {
        score: grade(m, n, d.answers),
        ms: t - m.at,
      }
      if (Object.keys(m.submit).length === 2) finishLive(s, m, t)
    }
    for (const i of m.ids) s.live[i] = m
    return { match: status(s, u, t) }
  }
  return government(s, u, users, t, a, d)
}
function government(s, u, users, t, a, d) {
  const n = u.n,
    x = X(s, u),
    privileged = n === s.pm || n === s.roles['财政'],
    r = s.r
  if (a === 'propose') {
    check(!s.revote, '改选期间暂停提案')
    const roll = Object.keys(r.members).map((z) => Number(z.slice(1)))
    check(!s.bill && roll.length >= 5, '需要五位议员且上案已结束')
    const kind = d.kind
    check(['税制', '书院', '济困', '通商', '工坊'].includes(kind))
    check(
      privileged || (kind !== '税制' && roll.includes(n) && x.proposed !== u.week),
      '非财政议案每人每周可提一次',
    )
    const people = users.filter((v) => v.p.side[0].cash < 150).map((v) => v.n)
    const cost = { 税制: 0, 书院: 40, 济困: 15 * people.length, 通商: 35, 工坊: 60 }[kind]
    check(r.treasury >= cost && !s.policies.includes(kind), '国库不足或政策已生效')
    if (kind === '工坊') check(s.policies.includes('通商'), '先通过通商')
    if (kind === '济困') check(s.policies.includes('书院') && people.length, '先通过书院且有受助者')
    if (kind === '税制') {
      check(Array.isArray(d.rates) && Number.isInteger(d.rate) && d.rate >= 2 && d.rate <= 7)
      taxIncrement(0, 1, d.rates)
      amount(d.salary, 20)
    }
    s.bill = {
      kind,
      cost,
      people,
      roll,
      votes: {},
      end: t + D,
      rate: d.rate,
      rates: d.rates,
      salary: d.salary,
    }
    trace(s, t, '提交议案 · ' + kind + ' · 预算 ' + cost)
    x.proposed = u.week
    return
  }
  if (a === 'ballot') {
    check(s.bill?.roll.includes(n) && typeof d.yes === 'boolean')
    s.bill.votes[n] = d.yes
    return
  }
  if (a === 'maintenance') {
    check(!x.maintain)
    const v = 3 * u.p.estate.level + u.p.estate.restored.length * 2
    pay(u, -v, '庄园与展馆养护')
    r.treasury += v
    x.maintain = true
    return
  }
  if (a === 'investigate') {
    const file = s.gifts.find((v) => v.id === d.id && v.conflict && !v.closed)
    check(
      file && ![file.from, file.to].includes(n) && !s.auditCases.some((c) => c.gift === file.id),
      '无法立案',
    )
    const high = [s.pm, s.roles['议长'], s.roles['检察官'], s.roles['财政']].includes(file.to)
    const prosecutor = s.roles['检察官'] === n
    check(prosecutor || file.sign.length >= 2, '请先联署或交检察官办理')
    check(!high || file.sign.length >= 2, '高阶职位须先完成两人联署，调查暂缓')
    trace(s, t, '监察立案 · 案号 ' + file.id + ' · ' + (high ? '联署复核' : '普通调查'))
    s.auditCases.push({
      gift: file.id,
      sign: file.sign.length >= 2 ? file.sign : [n, 0],
      end: t + (high ? D : 3600000),
      closed: false,
    })
    return
  }
  check(false, '未识别的操作')
}
