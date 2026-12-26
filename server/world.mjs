import { sale, trace } from './accounts.mjs'
import { check, day, stamp, makeRun, prize, apply } from './legacy.mjs'
import { randomUUID, randomInt } from 'node:crypto'
import { clockCN, scale, taxIncrement, promotePurchase } from '../rules40.mjs'
import {
  openLot,
  settle,
  closeMotion,
  openMotion,
  ensurePlayer,
  bonus,
  parts,
  families,
} from './core.mjs'
const D = 86400000,
  H = D / 24
const pay = (u, x, label) => {
  check(u.p.side[0].cash + x >= 0, '通宝不足')
  prize(u.p, 0, x, label)
}
const positive = (v, max = 100000) => {
  check(Number.isSafeInteger(v) && v > 0 && v <= max, '数额无效')
  return v
}
const name = (s, n) => s.users[n]?.p.name
const court = () => ({
  offers: [],
  cases: [],
  clean: 88,
  history: [],
  offices: [],
  missions: [],
  programs: {},
  round: 1,
})
function endMatch(s, m) {
  const [x, y] = m.ids,
    a = m.scores[x],
    b = m.scores[y]
  m.done = true
  if (!a && !b) return
  const diff = !a ? -1 : !b ? 1 : a.score - b.score || b.time - a.time
  m.winner = diff > 0 ? x : diff < 0 ? y : 0
  for (const i of m.ids) {
    const u = s.users[i],
      p = u.p
    if (!m.fun && m.winner === i) {
      p.wins++
      p.win++
      p.streak = Math.max(p.win, p.streak)
    } else if (!m.fun) p.win = 0
    u.mail.unshift(
      (m.fun ? '娱乐' : '公平') +
        '论道 · ' +
        (m.scores[i]?.score || 0) +
        ' 分 · ' +
        (m.winner ? name(s, m.winner) + ' 获胜' : '平局'),
    )
  }
}
export function tick(s, users, t) {
  s.courts ??= [court(), court()]
  s.start ??= t
  s.party ??= []
  s.city ??= 0
  const season = clockCN(t).weekId
  if (season !== s.season) {
    if (typeof s.season === 'string') s.city = 0
    s.season = season
  }
  for (const m of s.rooms) if (!m.done && m.end <= t) endMatch(s, m)
  s.rooms = s.rooms.filter((m) => m.end > t - 7 * D)
  advance(s, users, t)
}
export function social(s, u, users, a, d, t, text) {
  const { p, n } = u,
    { id, to, g, op } = d,
    r = s.r,
    other = users.find((x) => x.n === to && to !== n),
    today = day(t)
  const note = s.notes.find((x) => x.id === Number(id))
  if (a === 'notes') return { notes: s.notes }
  if (a === 'post') {
    const msg = { name: p.name, text: text(d.text, 240), time: stamp().replace('T', ' '), n }
    if (id) {
      check(note && note.replies.length < 50)
      note.replies.push(msg)
    } else {
      s.notes.unshift({ ...msg, id: ++s.seq, replies: [], likes: [] })
      s.notes.splice(100)
    }
    return
  }
  if (a === 'adopt') {
    check(note && !note.adopt)
    note.adopt = true
    pay(s.users[note.n], 20, '精选建议')
    s.users[note.n].p.estate.tips++
    return
  }
  if (a === 'remove') {
    check(note)
    s.notes.splice(s.notes.indexOf(note), 1)
    return
  }
  if (a === 'homes')
    return {
      homes: users.map(({ n, p }) => {
        const { notes, history, articles, ...view } = p.estate
        return { ...view, n, name: p.name }
      }),
    }
  if (a === 'like') {
    check(other && p.estate.visited !== today)
    p.estate.visited = today
    other.p.estate.liked++
    return
  }
  if (a === 'city') return { season: s.season, days: 7 - clockCN(t).dow, city: s.city }
  if (a === 'build') {
    check(p.estate.built !== today)
    pay(u, -10, '共建')
    p.estate.built = today
    p.estate.coop++
    if (++s.city % 25 === 0) for (const x of users) pay(x, 12, '地标建成')
    return
  }
  const games = s.rooms.filter((m) => m.ids.includes(n)),
    m = games.find((x) => x.id === (a === 'submit' ? d.room : id))
  const opponent = (x) => x.ids.find((i) => i !== n)
  if (a === 'rooms')
    return {
      users: users.filter((x) => x !== u).map((x) => ({ n: x.n, name: x.p.name })),
      rooms: games.map((x) => ({
        id: x.id,
        other: name(s, opponent(x)),
        status:
          x.fun && !x.done
            ? x.scores[n]
              ? '娱乐 · 已交卷'
              : '娱乐 · 待作答'
            : x.done
              ? x.winner
                ? name(s, x.winner) + '胜'
                : '已结束'
              : x.scores[n]
                ? '已交卷'
                : '待作答',
        ready: !x.done && !x.scores[n],
        canCancel: !x.done && x.ids[0] === n && !Object.keys(x.started).length,
      })),
    }
  if (a === 'challenge') {
    check(
      other &&
        games.filter((x) => !x.done).length < 5 &&
        !games.some((x) => !x.done && x.ids.includes(to)),
    )
    s.rooms.unshift({
      id: ++s.seq,
      ids: [n, to],
      fun: d.fun === true,
      paper: makeRun(p, { type: 'duel', g }),
      scores: {},
      started: {},
      progress: {},
      end: t + 6 * H,
    })
    return
  }
  if (a === 'cancel') {
    check(m && !m.done && m.ids[0] === n && !Object.keys(m.started).length)
    m.done = true
    return
  }
  if (a === 'enter') {
    check(m && !m.done && !m.scores[n])
    m.started[n] ??= t
    u.run = { ...structuredClone(m.paper), at: m.started[n], id: randomUUID(), room: id, fun: m.fun }
    return { run: u.run, elapsed: t - u.run.at }
  }
  if (a === 'pulse') {
    check(m)
    const o = opponent(m)
    m.progress[n] = positive(d.answered + 1, 7) - 1
    return {
      other: name(s, o),
      active: !!m.started[o],
      submitted: !!m.scores[o],
      progress: m.progress[o] || 0,
      done: m.done,
      winner: m.winner,
    }
  }
  if (a === 'submit') {
    check(m && !m.done && !m.scores[n])
    const q = ensurePlayer(s.r, String(n))
    const extra = m.fun
      ? q.gear.length +
        Math.min(5, p.estate.love[p.estate.pet]) +
        Object.values(q.buffs).filter((v) => v > t).length * 2 +
        (u.ascend || 0)
      : 0
    let combo = 0,
      peak = 0,
      ap = 0,
      shield = 0,
      counter = 0
    if (m.fun)
      for (const item of d.res.report) {
        if (item.ok) {
          combo++
          ap++
          if (combo % 3 === 0 && ap >= 3) {
            counter += 2
            ap -= 3
          }
        } else if (combo && q.ex?.shields > 0) {
          q.ex.shields--
          shield++
        } else if (combo && q.buffs.brush > t) q.buffs.brush = t
        else combo = 0
        peak = Math.max(combo, peak)
      }
    const combat = ShuRules.stats(p, q, q.ex ?? ShuRules.fresh(), t)
    const trigger = m.fun && randomInt(100) < combat.crit
    const boost = m.fun ? Math.min(10, Math.floor(combat.power / 85)) + (trigger ? 4 : 0) : 0
    const score = d.res.right * 10 + extra + peak + boost + counter
    if (m.fun)
      d.res.extra +=
        ' · 剩余行动 ' +
        ap +
        ' 反击 +' +
        counter +
        ' 护盾 ×' +
        shield +
        ' · 战力加成 ' +
        boost +
        (trigger ? ' 暴击' : '')
    d.res.extra += m.fun ? ' · 娱乐加成 +' + extra + ' · 连击 +' + peak : ' · 公平局'
    m.scores[n] = { score, time: d.res.time }
    if (m.scores[opponent(m)]) endMatch(s, m)
    return
  }
  if (['court', 'decree'].includes(a)) {
    check(g === 0 || g === 1)
    const c = s.courts[g],
      rank = users
        .filter((x) => x.p.side[g].title)
        .sort((x, y) => {
          let a = x.p.side[g],
            b = y.p.side[g]
          return b.title - a.title || b.star - a.star || b.xp - a.xp
        })
    const cabinet = g ? [s.pm].filter(Boolean) : rank.slice(0, 6).map((x) => x.n),
      head = cabinet[0] === n,
      z = p.side[g],
      watch = !!z.title && !cabinet.includes(n) && !c.dismissed
    if (a === 'court')
      return {
        ...c,
        cabinet,
        head,
        watch,
        purse: r.treasury,
        members: users.map((x) => ({ name: x.p.name, n: x.n, t: x.p.side[g].title })),
        offers: c.offers.filter((x) => [x.from, x.to].includes(n)),
      }
    const b = c.bill,
      offer = c.offers.find((x) => x.id === id),
      file = c.cases.find((x) => x.id === id)
    if (op === 'notice') {
      check(head)
      c.notice = text(d.text, 90)
    } else if (op === 'nominate') {
      check(
        head &&
          other?.p.side[g].title &&
          Number.isInteger(id) &&
          id >= 0 &&
          id < 6 &&
          !c.offices.includes(to),
      )
      c.offices[id] = to
    } else if (op === 'mission') {
      check(c.offices[id] === n && r.treasury >= 30 && c.missions[id]?.d !== today)
      r.treasury -= 30
      c.missions[id] = { d: today, claimed: [] }
    } else if (op === 'propose') {
      check(head && b?.date !== today && Number.isInteger(id) && id >= 0 && id <= 5 + g)
      c.bill = {
        date: today,
        kind: id,
        votes: [],
        no: [],
        abs: [],
        need: Math.floor(users.length / 2) + 1,
        cost: [30, 50, 5 * users.length, 150, 0, 90, 50][id],
      }
    } else if (['agree', 'against', 'abstain'].includes(op)) {
      check(b?.date === today && !b.end && ![...b.votes, ...b.no, ...b.abs].includes(n))
      b[op === 'agree' ? 'votes' : op === 'against' ? 'no' : 'abs'].push(n)
      if (b.votes.length >= b.need) {
        check(r.treasury >= b.cost, '国库不足')
        r.treasury -= b.cost
        b.end = true
        if (!b.kind) {
          c.dismissed = false
          c.clean = Math.min(100, c.clean + 12)
        } else if (b.kind === 1) s.city += 10
        else if (b.kind === 2) for (const x of users) pay(x, 5, '助学金')
        else c.programs[b.kind] = t + 3 * D
      }
    } else if (op === 'reform') {
      check(z.rep >= 10)
      z.rep -= 10
      c.clean = Math.min(100, c.clean + 8)
    } else if (op === 'dismiss') {
      check(cabinet.includes(n) && c.clean <= 40)
      c.dismissed = true
    } else if (op === 'offer') {
      check(z.title && other?.p.side[g].title > z.title && !z.parts[2] && z.lastOffer !== today)
      z.lastOffer = today
      c.offers.push({ from: n, to, id: ++s.seq })
    } else if (op === 'accept' || op === 'decline') {
      check(offer && (offer.to === n || (op === 'decline' && offer.from === n)))
      if (op === 'accept') {
        const src = s.users[offer.from]
        check(z.parts[2] && !src.p.side[g].parts[2])
        pay(src, -20, '请托')
        pay(u, 20, '请托')
        z.parts[2] = 0
        src.p.side[g].parts[2] = 1
        c.clean = Math.max(0, c.clean - 16)
        c.cases.push({ id: ++s.seq, suspect: n, proof: 0 })
      }
      c.offers.splice(c.offers.indexOf(offer), 1)
    } else if (op === 'investigate') {
      check(watch && file && file.proof < 2 && z.rep >= 5)
      z.rep -= 5
      file.proof++
    } else if (op === 'impeach') {
      check(watch && file)
      if (file.proof < 2) {
        check(z.rep >= 15)
        z.rep -= 15
      } else {
        const x = s.users[file.suspect],
          v = Math.min(20, x.p.side[0].cash)
        pay(x, -v, '追缴')
        r.treasury += v
        c.cases.splice(c.cases.indexOf(file), 1)
      }
    } else check(false)
    c.history.unshift(p.name + ' · ' + op)
    c.history.splice(12)
    return
  }
  return manage(s, u, users, a, d, t, text)
}
export function practice(s, u, run, res, t) {
  if (!res.used || run.fun) return
  const profile = ensurePlayer(s.r, String(u.n))
  const f = families[(u.zodiac ?? u.p.estate.pet) % 3]
  if (profile.buffs.bond > t && profile.gear.some((k) => k.endsWith(f + '·衣'))) {
    u.goods ??= {}
    const dye = f + '系染料'
    u.goods[dye] = (u.goods[dye] || 0) + 1
    profile.buffs.bond = t
  }
  s.r.treasury += 2
  u.fiber = (u.fiber || 0) + 1
  for (const c of s.courts) {
    if (c.programs[3] > t) pay(u, Math.floor((res.money[0] + res.money[1]) / 5), '法案加成')
    const tasks = [
      ['exam', 'select'].includes(run.type) && res.pass,
      run.type === 'paper',
      run.g === 2 && res.pass,
      run.type === 'duel',
      run.type === 'review',
      run.type === 'level' && res.pass,
    ]
    c.missions.forEach((m, i) => {
      if (tasks[i] && m?.d === day() && m.claimed.length < 5 && !m.claimed.includes(u.n)) {
        m.claimed.push(u.n)
        pay(u, 6, '悬赏')
      }
    })
  }
}
export function extension(s, u, users, t) {
  const { policy, treasury } = s.r
  const citizens = users.map((x) => ({
    n: x.n,
    name: x.p.name,
    points: x.points,
    streak: x.p.streak,
    stand: x.stand,
    skin: x.skin,
    fair: x.fair?.week === x.week ? x.fair : null,
    look: x.look,
    signature: x.signature || '',
    pet: x.p.estate.pet,
    sex: x.p.sex,
    power: ShuRules.stats(
      x.p,
      ensurePlayer(s.r, String(x.n)),
      ensurePlayer(s.r, String(x.n)).ex ?? ShuRules.fresh(),
      t,
    ).power,
  }))
  return {
    ...publicWorld(s, u, users, t),
    now: t,
    lesson: policy.bonusDay === day(t) ? policy.lesson : -1,
    points: u.points,
    claimed: u.claimed,
    goods: u.goods || {},
    mail: u.mail.slice(0, 60),
    history: u.history || [],
    draws: u.draws?.slice(0, 10) || [],
    citizens: hiddenRanks(citizens, s.hidden > t),
    treasury,
    fee: policy.fee,
    market: policy.market,
    paused: policy.paused,
  }
}
function income(s, x, v, label, auction = false) {
  const tax = taxIncrement(x.income || 0, v, s.rates)
  s.r.treasury += tax
  x.income = (x.income || 0) + v
  if (auction) ensurePlayer(s.r, String(x.n)).coins -= tax
  else pay(x, v - tax, label)
  x.mail.unshift(label + ' · 净得 ' + (v - tax) + ' 通宝，所得税 ' + tax)
}
function advance(s, users, t) {
  const r = s.r,
    w = clockCN(t).weekId,
    start = Date.parse(w + 'T00:00:00+08:00'),
    deadline = start + D + 18 * H
  s.listings ??= []
  s.sales ??= []
  s.gifts ??= []
  closeMotion(r, t)
  if (t >= deadline && s.catalog !== w) {
    const total = scale(users.length).lots,
      count = Object.values(r.lots).filter((l) => l.week === w).length
    for (let i = count; i < total; i++) {
      const k = i + Math.floor(start / (7 * D))
      openLot(
        r,
        {
          lot: w + '-' + i,
          item: ShuRules.grades[k % ShuRules.grades.length] + '·' + families[k % 3] + '·' + parts[k % 4],
          min: 10 + 5 * (k % ShuRules.grades.length),
          active: users.length,
        },
        deadline - 1,
      )
    }
    s.catalog = w
  }
  for (const result of settle(r, t)) {
    const l = r.lots['$' + result.lot]
    if (l.price)
      sale(
        s,
        t,
        '拍卖',
        l.item,
        l.price,
        promotePurchase(l.price, l.fee).treasuryCredit,
        l.winner,
        l.owner,
      )
    for (const [key, v] of Object.entries(l.bids)) {
      const x = s.users[key.slice(1)],
        won = String(x.n) === result.winner
      x.mail.unshift(
        l.item +
          (won ? ' 成交 ' + result.price : ' 未中标') +
          '，退回 ' +
          (v + (l.reserves?.[key] || 0) - (won ? result.price + (l.tax || 0) : 0)),
      )
    }
    if (l.owner) {
      const x = s.users[l.owner]
      if (l.price) income(s, x, promotePurchase(l.price, l.fee).sellerCredit, '寄售 ' + l.item, true)
      else x.mail.unshift(l.item + ' 流拍退回')
    }
  }
  for (const sale of s.sales) if (!sale.done && sale.end <= t) deliver(s, sale)
  govern(s, users, t, start)
}
function deliver(s, o) {
  sale(
    s,
    o.end,
    '织造',
    '织锦',
    o.price,
    promotePurchase(o.price, o.fee).treasuryCredit,
    o.buyer,
    o.owner,
  )
  const x = s.users[o.buyer]
  x.cloth = (x.cloth || 0) + 1
  o.done = true
  const pay = promotePurchase(o.price, o.fee)
  s.r.treasury += pay.treasuryCredit
  income(s, s.users[o.owner], pay.sellerCredit, '织锦售出')
  x.mail.unshift('织锦到账 · ' + o.price + ' 通宝')
}
function publicWorld(s, u, users, t) {
  const own = (x) => [x.buyer, x.owner].includes(u.n)
  return {
    crown: u.crown,
    zodiac: u.zodiac,
    skin: u.skin,
    ascend: u.ascend || 0,
    suggestions: s.notes.slice(0, 10),
    look: u.look,
    fiber: u.fiber || 0,
    cloth: u.cloth || 0,
    income: u.income || 0,
    listings: s.listings,
    sales: s.sales.filter((x) => !x.done && own(x)),
    ...politicalView(s, u, users, t),
  }
}
function manage(s, u, users, a, d, t, text) {
  const { n, p } = u,
    r = s.r,
    profile = ensurePlayer(r, String(n)),
    { id } = d
  u.cloth ??= 0
  if (a === 'zodiac') {
    check(
      Number.isInteger(d.i) && d.i >= 0 && d.i < 12 && u.p.estate.days > d.i,
      '每个学习日解锁一位生肖伙伴',
    )
    u.zodiac = d.i
    return
  }
  if (a === 'recommend') {
    const note = s.notes.find((x) => x.id === id)
    check(note && !note.likes.includes(n))
    note.likes.push(n)
    return
  }
  if (a === 'skin') {
    check(
      Array.isArray(d.items) &&
        d.items.length <= 4 &&
        d.items.every((k) => profile.bag.includes(k)) &&
        new Set(d.items.map((k) => k.split('·')[2])).size === d.items.length,
    )
    if (profile.ex?.styles) delete profile.ex.styles[profile.ex.hero]
    u.layered = true
    u.skin = d.items
    delete u.studio
    return
  }
  if (a === 'ascend') {
    check((u.ascend || 0) < 5 && u.goods?.['兑换碎片'] >= 1, '需要周奖兑换碎片')
    u.goods['兑换碎片']--
    u.ascend = (u.ascend || 0) + 1
    return
  }
  if (a === 'look') {
    check(Array.isArray(d.look) && d.look.length === 4 && d.look.every((x) => x === 0 || x === 1))
    if (profile.ex?.styles) delete profile.ex.styles[profile.ex.hero]
    u.layered = true
    if (d.studio != null) {
      const opt = d.studio,
        unlocked = profile.ex?.decor || []
      check(
        Array.isArray(opt) && opt.length === 5 && opt.every((b) => b === 0 || b === 1),
        '搭配格式错误',
      )
      check(
        ['裙摆', '耳饰', '团扇'].every((k, i) => !opt[i + 1] || unlocked.includes(k)) &&
          (!opt[4] || unlocked.some((k) => k.endsWith('染料'))),
        '配饰尚未解锁',
      )
      u.studio = opt
    } else delete u.studio
    u.look = d.look
    return
  }
  if (a === 'signature') {
    u.signature = text(d.text, 40)
    return
  }
  if (a === 'weave') {
    check(u.fiber >= 2, '需要两份桑麻')
    u.fiber -= 2
    u.cloth++
    return
  }
  if (a === 'recycle') {
    check(u.cloth > 0)
    u.cloth--
    income(s, u, s.policies?.includes('工坊') ? 16 : 12, '官营回收')
    return
  }
  if (['sell', 'buy', 'consign'].includes(a)) check(r.policy.market, '市场已关闭')
  if (a === 'sell') {
    check(
      u.cloth > 0 &&
        (s.exchange || []).filter((x) => x.n === n).length +
          s.listings.filter((x) => x.owner === n).length <
          (s.limit || 3),
      '库存不足或挂牌已满',
    )
    u.cloth--
    s.listings.push({
      id: ++s.seq,
      owner: n,
      price: positive(d.price),
      fee: Math.max(2, r.policy.fee - (s.policies?.includes('通商') ? 1 : 0)),
    })
    return
  }
  if (a === 'unsell' || a === 'buy') {
    const o = s.listings.find((x) => x.id === id)
    check(o, '已下架')
    if (a === 'unsell') {
      check(o.owner === n)
      u.cloth++
    } else {
      check(o.owner !== n)
      pay(u, -o.price, '购入托管')
      s.sales.push({ ...o, buyer: n, end: t + 10 * 60000 })
    }
    s.listings.splice(s.listings.indexOf(o), 1)
    return
  }
  if (a === 'confirm' || a === 'refund') {
    const o = s.sales.find((x) => x.id === id && !x.done && x.buyer === n)
    check(o, '交易已结束')
    if (a === 'confirm') deliver(s, o)
    else {
      pay(u, o.price, '退款')
      s.users[o.owner].cloth++
      o.done = true
      s.users[o.owner].mail.unshift('买家退款，织锦已退回')
    }
    return
  }
  if (a === 'consign') {
    if (u.skin?.includes(d.item)) u.skin = u.skin.filter((k) => k !== d.item)
    openLot(
      r,
      {
        lot: randomUUID(),
        owner: String(n),
        item: d.item,
        min: positive(d.price),
        active: users.length,
      },
      t,
    )
    return
  }
  return politics(s, u, users, a, d, t, text)
}
const roles = ['人事', '财政', '商务', '议长', '党鞭', '检察官']
function parties(s, users, t) {
  const weight = s.courts[1].programs[6] > t ? 0.5 : 0.3
  const q = s.party.map((x) => {
    const group = users.filter((u) => u.party === x.id),
      votes = users.filter((u) => u.ballot === x.id).length
    return {
      ...x,
      n: group.length,
      votes,
      leader: name(s, x.chief),
      xp: group.reduce((v, u) => v + Math.min(1000, u.p.side[1].xp), 0) / group.length,
    }
  })
  const total = (k) => q.reduce((v, x) => v + x[k], 0)
  const ratio = (x) =>
    weight * (total('xp') ? x.xp / total('xp') : 1 / q.length) +
    (1 - weight) * (total('votes') ? x.votes / total('votes') : 1 / q.length)
  for (const x of q) x.seats = 0
  for (let i = 0; i < 20 && q.length; i++)
    q.reduce((a, b) => (ratio(a) * 20 - a.seats >= ratio(b) * 20 - b.seats ? a : b)).seats++
  for (const x of q) {
    x.coalition = q.filter((y) => (y.support || y.id) === x.id).reduce((v, y) => v + y.seats, 0)
    x.supportName = q.find((y) => y.id === (x.support || x.id))?.name
  }
  return q
}
function recover(s, file, t) {
  const x = s.users[file.to],
    v = Math.min(file.amount, x.p.side[0].cash)
  pay(x, -v, '违规追缴')
  s.r.treasury += v
  if (v) trace(s, t, '追缴 · 案号 ' + file.id + ' · 余款 ' + (file.amount - v), v)
  file.amount -= v
  file.closed = !file.amount
  if (file.closed) {
    for (const k in s.roles) if (s.roles[k] === file.from) delete s.roles[k]
    delete s.jobs[file.from]
    if (s.feature === file.from) delete s.feature
  }
}
function resetTerm(s) {
  s.bill = null
  s.feePlan = null
  s.r.motion = null
  for (const g of s.gifts || [])
    if (!g.closed && !g.conflict) {
      if (!g.accepted) pay(s.users[g.from], g.amount, '换届退还托管礼物')
      g.closed = true
    }
}
function govern(s, users, t, start) {
  s.jobs ??= {}
  s.roles ??= {}
  s.candidates ??= []
  s.term ??= 1
  if (s.elect !== start) {
    s.elect = start
    s.candidates = []
    for (const x of users) {
      delete x.choice
      delete x.ballot
    }
  }
  if (t >= start + 20 * H && s.sworn !== start) {
    const votes = (i) => users.filter((x) => x.choice === i).length
    const lead = s.candidates.filter(votes).sort((a, b) => votes(b) - votes(a))[0]
    const coalition = parties(s, users, t).find((x) => x.coalition >= 11 && x.votes)
    if (!s.revote) s.pm = lead || coalition?.chief || 0
    resetTerm(s)
    s.roles = {}
    s.nomination = null
    s.jobs = {}
    s.courts[1].offices = []
    s.sworn = start
    s.term++
    s.feature = 0
  }
  for (const x of s.gifts)
    if (x.sign?.length >= 2 && !x.closed && (x.to === s.roles['议长'] || x.review <= t)) recover(s, x, t)
}
function politicalView(s, u, users, t) {
  return {
    stand: !!u.stand,
    nomination: s.nomination,
    job: s.jobs[u.n],
    agenda: s.party.find((q) => q.id === u.party)?.agenda,
    feePlan: s.feePlan,
    firstLot: s.firstLot,
    pm: s.pm,
    roles: s.roles,
    candidates: s.candidates,
    choice: u.choice,
    roleNames: roles,
    limit: s.limit || 3,
    feature: s.feature,
    hidden: s.hidden > t,
    closedRoll: !!s.r.electedUntil && t < s.r.electedUntil,
    salary: s.salary || 5,
    rates: s.rates || [5, 10, 15, 20],
    gifts: s.gifts.filter((x) => !x.closed && (x.from === u.n || x.to === u.n || x.conflict)),
    voting: t < s.elect + 20 * H,
  }
}
function politics(s, u, users, a, d, t, text) {
  const n = u.n,
    { id, to, role } = d,
    r = s.r,
    target = users.find((x) => x.n === to && to !== n),
    mine = s.party.find((x) => x.id === u.party),
    party = s.party.find((x) => x.id === id),
    head = s.pm === n,
    voting = t < s.elect + 20 * H
  const note = s.gifts.find((x) => x.id === id && !x.closed)
  function conflict(actorId = n) {
    for (const x of s.gifts)
      if (!x.closed && x.accepted && x.to === actorId && x.from === to) {
        if (!x.conflict) {
          trace(s, t, '任命利益冲突 · 案号 ' + x.id + ' · №' + x.from + ' 与 №' + actorId, x.amount)
          const actor = ensurePlayer(s.r, String(actorId))
          actor.ex ??= ShuRules.fresh()
          actor.ex.corrupt = (actor.ex.corrupt || 0) + x.amount
        }
        x.chain = { nomination: s.nomination?.by, approval: n, at: t, action: a }
        x.conflict = true
        x.sign ??= []
      }
  }
  if (a === 'election')
    return {
      parties: parties(s, users, t),
      pm: head,
      govt: s.pm ? { leader: name(s, s.pm) } : null,
      mine: mine?.id,
      canSupport: mine?.chief === n,
      partyWeight: s.courts[1].programs[6] > t ? 0.5 : 0.3,
      term: s.term,
      vote: s.party.find((x) => x.id === u.ballot)?.name,
    }
  if (a === 'party') {
    check(!mine)
    text(d.name, 10)
    apply(u.p, 'party', d)
    u.party = ++s.seq
    s.party.push({ id: u.party, name: d.name, pledge: d.pledge, chief: n, emblem: d.emblem })
    return
  }
  if (a === 'join') {
    if (!id) {
      check(mine)
      u.party = 0
      if (mine.chief === n) {
        mine.chief = users.find((x) => x.party === mine.id)?.n
        if (!mine.chief) s.party.splice(s.party.indexOf(mine), 1)
      }
    } else {
      check(
        !mine &&
          party &&
          users.filter((x) => x.party === id).length < scale(Math.max(50, users.length)).partyLimit,
      )
      u.party = id
    }
    return
  }
  if (a === 'support') {
    check(mine?.chief === n && party)
    mine.support = id
    return
  }
  if (a === 'vote') {
    check(voting && party, '周一 20 点前投票')
    u.ballot = id
    return
  }
  if (a === 'candidate') {
    check(voting && !s.candidates.includes(n))
    s.candidates.push(n)
    return
  }
  if (a === 'elect') {
    check(voting && s.candidates.includes(to))
    u.choice = to
    return
  }
  if (a === 'dissolve') {
    check(head)
    s.pm = 0
    s.roles = {}
    s.jobs = {}
    s.nomination = null
    s.courts[1].offices = []
    s.feature = 0
    resetTerm(s)
    // A regular transfer of power always takes precedence over a late snap election.
    const start = Date.parse(clockCN(t).weekId + 'T00:00:00+08:00')
    const transition = start + 20 * H + (t >= start + 20 * H ? 7 * D : 0)
    s.hidden = Math.min(t + 12 * H, transition)
    delete s.r.electedUntil
    const people = users.filter((x) => s.r.members['$' + x.n]).map((x) => x.n)
    s.revote = { people, end: s.hidden, transition }
    trace(s, t, '解散议会 · 暂停公布排名，开放改选登记')
    s.candidates = []
    for (const x of users) {
      delete x.ballot
      delete x.choice
    }
    for (const x of s.party) delete x.support
    return
  }
  if (a === 'appoint') {
    check(head && target && roles.includes(role) && !Object.values(s.roles).includes(to))
    s.roles[role] = to
    conflict()
    return
  }
  if (a === 'nomination') {
    check(
      s.roles['人事'] === n &&
        target &&
        to !== s.pm &&
        !Object.values(s.roles).includes(to) &&
        !s.jobs[to],
    )
    s.nomination = { to, by: n }
    return
  }
  if (a === 'hire') {
    check(head && s.nomination?.to === to && target && !Object.values(s.roles).includes(to))
    s.jobs[to] = '书记员'
    conflict(s.nomination.by)
    conflict()
    s.nomination = null
    return
  }
  if (a === 'agenda') {
    check(s.roles['党鞭'] === n && mine)
    mine.agenda = text(d.text, 60)
    return
  }
  if (a === 'feePlan') {
    check(s.roles['商务'] === n && d.fee >= 2)
    s.feePlan = positive(d.fee, 5)
    return
  }
  if (a === 'priority') {
    check(s.roles['商务'] === n)
    const l = r.lots['$' + id]
    check(l && l.status === 'open' && l.owner !== String(n))
    s.firstLot = id
    return
  }
  if (a === 'motion') {
    check(s.roles['议长'] === n && (!s.feePlan || s.feePlan === d.fee))
    s.feePlan = null
    openMotion(r, randomUUID(), d.fee, t)
    return
  }
  if (a === 'commerce') {
    check(s.roles['商务'] === n && d.limit >= 3)
    s.limit = positive(d.limit, 6)
    if (to) {
      check(target)
      s.feature = to
      conflict()
    }
    return
  }
  if (a === 'wage') {
    check(
      (Object.values(s.roles).includes(n) || s.jobs[n]) &&
        u.paid !== day(t) &&
        r.treasury >= (s.salary || 5),
    )
    u.paid = day(t)
    r.treasury -= s.salary || 5
    pay(u, s.salary || 5, '公职薪资')
    trace(s, t, '公职薪资 · №' + n, -(s.salary || 5))
    return
  }
  if (a === 'gift') {
    check(target)
    const amount = positive(d.amount, 1000)
    pay(u, -amount, '私礼托管')
    s.gifts.push({ id: ++s.seq, from: n, to, amount })
    return
  }
  if (a === 'respond') {
    check(note?.to === n && !note.accepted)
    if (d.yes === true) {
      pay(u, note.amount, '收礼')
      note.accepted = true
    } else {
      pay(s.users[note.from], note.amount, '退礼')
      note.closed = true
    }
    return
  }
  if (a === 'sign') {
    check(note?.conflict && ![note.to, note.from, ...note.sign].includes(n) && note.sign.length < 2)
    note.sign.push(n)
    trace(s, t, '联署 · 案号 ' + note.id + ' · ' + note.sign.length + ' / 2')
    if (note.sign.length === 2) note.review = t + D
    return
  }
  if (a === 'review') {
    check(s.roles['议长'] === n && note?.sign?.length === 2 && ![note.from, note.to].includes(n))
    recover(s, note, t)
    return
  }
  if (a === 'letter') {
    check(target)
    target.mail.unshift('№' + n + ' ' + u.p.name + ' · ' + text(d.text, 140))
    return
  }
  check(false, '未知操作')
}

function hiddenRanks(rows, hide) {
  return hide ? rows.map(({ power, ...x }) => x) : rows
}
