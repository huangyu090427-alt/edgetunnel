import { ladderReport } from './server/ladder.mjs'
import { maintain, rankPay } from './server/maintenance.mjs'
import { upgrade } from './server/upgrade.mjs'
import * as Society from './server/society.mjs'
import { createServer } from 'node:http'
import {readFileSync} from 'node:fs'
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto'
import * as L from './server/legacy.mjs'
import * as R from './server/core.mjs'
import { funds, account, trace } from './server/accounts.mjs'
import { auctionTimes, clockCN, weekThresholds } from './rules40.mjs'
import { social, tick, extension, practice } from './server/world.mjs'
const { check, day, prize } = L,
  env = process.env,
  secret = env.TEACHER_PASSWORD,
  invite = env.CLASS_KEY
check(secret?.length >= 12 && invite?.length >= 8 && secret !== invite, '请设置教师密码与独立班级邀请码')
process.umask(0o077)
const mode=env.SHITU_STORAGE || (env.DATABASE_URL?'postgres':'sqlite')
check(['postgres','sqlite'].includes(mode),'未知存储方式')
check(!(mode==='postgres'&&env.DB_PATH),'云库与本地路径不可同时设置')
check(!(mode==='sqlite'&&env.DATABASE_URL),'本地模式请移除云库地址')
const storage=mode==='postgres'?(await import('./server/postgres.mjs')).postgres():await import('./server/sqlite.mjs')
if(mode==='postgres')await storage.ready()
const hash = (x) => createHash('sha256').update(String(x)).digest(),
  key = (x) => hash(x).toString('hex'),
  uid = () => randomBytes(24).toString('hex')
const initial = () => ({
  users: { 0: { p: L.fresh('史途先生'), n: 0 } },
  sessions: {},
  cfg: { limit: false, start: '18:30', end: '22:00', lesson: 0, task: '' },
  next: 1,
  r: R.init(),
  notes: [],
  rooms: [],
  seq: 0,
})
const text = (v, n) => {
  check(
    typeof v === 'string' && v.trim() && v.length <= n && !/^[=+@-]|[<>\x00-\x1f]/.test(v.trim()),
    '请检查文字长度和字符',
  )
  return v.trim()
}
function payout(u) {
  const rewards = ['20 通宝', '染料', '兑换碎片', '展柜饰品', '可选配饰券']
  u.goods ??= {}
  while (u.claimed < weekThresholds.filter((x) => u.points >= x).length) {
    const j = u.claimed++,
      item = j === 3 && (u.goods['展柜饰品'] || u.hasCabinet) ? '兑换碎片' : rewards[j]
    if (!j) prize(u.p, 0, 20, '周奖')
    else u.goods[item] = (u.goods[item] || 0) + 1
    u.mail.unshift(u.week + ' · 已到账 ' + item)
  }
}
async function route(s, b, t, tx) {
  const { action: a, data: d = {}, session } = b
  const internal = b === timerJob
  check(typeof a === 'string' && d && typeof d === 'object')
  for (const [k, v] of Object.entries(s.sessions)) if (v.end < t) delete s.sessions[k]
  let token, n
  if (a === 'login') {
    if (d.code === 'TEACHER-2026') {
      check(
        typeof d.password === 'string' && timingSafeEqual(hash(d.password), hash(secret)),
        '教师密码错误',
      )
      n = 0
    } else {
      if (Number.isSafeInteger(d.number)) {
        n = Society.recoverLogin(s, d)
      } else {
        check(/^STU-[A-Za-z0-9]{12,64}$/.test(d.code) && typeof d.code === 'string', '登录码无效')
        check(!s.revoked?.[key(d.code)], '此登录码已作废')
        n = Object.values(s.users).find((x) => x.code === key(d.code))?.n
        if (!n) {
          check(!s.r.policy.lockJoin, '老师已关闭建号')
          check(d.invite === invite, '请输入班级邀请码')
          check(s.next <= 500, '班级容量已满')
          n = s.next++
          s.users[n] = { n, code: key(d.code), p: L.fresh(), mail: [] }
        }
      }
    }
    token = uid()
    s.sessions[key(token)] = { n, end: t + 86400000 }
  } else if (internal) n = 0
  else n = s.sessions[key(session)]?.n
  const u = s.users[n]
  check(u, '连接过期，请重新登录')
  const admin = n === 0,
    p = u.p,
    id = String(n),
    cfg = s.cfg,
    ctx = {
      user: id,
      teacher: admin,
      realm: 'class',
      classId: 'class',
      authorizedClasses: admin ? ['class'] : [],
      leisure:
        L.openNow(cfg) ||
        (a === 'v4.bid' &&
          s.r.policy.auctionWindow === true &&
          t >= auctionTimes(s.r.policy, t).live &&
          t < auctionTimes(s.r.policy, t).end),
    }
  R.guard(ctx, a)
  const users = Object.values(s.users).filter((x) => x.n && x.p.registered),
    week = clockCN(t).weekId
  for (const x of [...users, ...(users.includes(u) ? [] : [u])]) {
    x.mail ??= []
    if (x.week !== week) {
      if (x.week) {
        payout(x)
        ;(x.history ??= []).push([x.week, x.points])
      }
      Object.assign(x, { week, points: 0, claimed: 0, income: 0 })
    }
  }
  rankPay(s, users, t)
  const r = s.r
  for (const x of Object.values(s.users)) R.ensurePlayer(r, String(x.n)).coins = x.p.side[0].cash
  const prior = Object.values(s.users).map((x) => [x, x.p.side[0].cash])
  Society.tick(s, users, t)
  tick(s, users, t)
  // World timers can affect the legacy wallet (refunds and recovery) and the auction wallet independently.
  for (const [x, old] of prior) R.ensurePlayer(r, String(x.n)).coins += x.p.side[0].cash - old
  const sync = () => {
    for (const x of Object.values(s.users)) {
      const diff = R.ensurePlayer(r, String(x.n)).coins - x.p.side[0].cash
      if (diff) prize(x.p, 0, diff, '拍卖结算')
    }
  }
  sync()
  if (internal) return { ok: true }
  const base = { ok: true, p, cfg }
  if (a === 'login') return { ...base, token, num: n, admin }
  if (a === 'logout') {
    delete s.sessions[key(session)]
    return { ok: true }
  }
  if (a === 'register') {
    check(!admin && !p.registered)
    u.real = text(d.real, 24)
    p.name = text(d.name, 16)
    p.registered = true
    u.layered = true
    return base
  }
  check(admin || p.registered, '请先登记')
  if (a === 'recoverAccount' || a === 'mergeEmpty') {
    check(admin)
    const main = s.users[d.number],
      other = s.users[d.duplicate]
    check(Number.isSafeInteger(d.number) && main?.n && main.p.registered, '请选择已登记主账号')
    const merge = a === 'mergeEmpty'
    if (merge) {
      check(
        Number.isSafeInteger(d.duplicate) &&
          other?.n &&
          other !== main &&
          !other.p.registered &&
          !other.merged,
        '只能合并未登记的空账号',
      )
      ;(s.revoked ??= {})[other.code] = true
      other.merged = main.n
      delete other.code
    }
    const code = 'STU-' + uid()
    ;(s.revoked ??= {})[main.code] = true
    main.code = key(code)
    delete main.pw
    for (const [k, v] of Object.entries(s.sessions))
      if (v.n === main.n || (merge && v.n === other.n)) delete s.sessions[k]
    r.audit.push({ at: t, action: a, user: main.n, duplicate: merge ? other.n : null })
    r.audit = r.audit.slice(-500)
    main.mail.unshift('教师已重置登录码，请重新设置口令')
    return { ...base, code }
  }
  if (a === 'config') {
    L.validCfg(d)
    check(d.lesson >= 0 && d.lesson < 24)
    const { start, end, task, lesson, limit } = d
    s.cfg = { start, end, task, lesson, limit }
    // Teacher task and daily bonus are independent.
    return { ...base, cfg: s.cfg }
  }
  if (a === 'ladderReport') return { ok: true, weeks: ladderReport(s) }
  if (a === 'communityAudit') {
    check(admin)
    return {
      ...base,
      members: users.map((v) => ({ n: v.n, name: v.p.name, quiet: !!v.quiet })),
      news: s.news,
      history: s.moderation || [],
      books: s.books || {},
    }
  }
  if (a === 'moderate') {
    check(admin)
    const subject = users.find((v) => v.n === d.n)
    check(subject, '请选择学号')
    check(['mute', 'unmute', 'profile', 'wall'].includes(d.op))
    if (d.op === 'profile') {
      subject.signature = ''
      const ex = R.ensurePlayer(s.r, String(subject.n)).ex
      if (ex) delete ex.avatar
    } else if (d.op === 'wall') {
      s.news = s.news.filter((line) => s.speakers?.[line] !== subject.n)
      for (const v of users) {
        const book = R.ensurePlayer(s.r, String(v.n)).ex?.land
        if (book) book.notes = book.notes.filter((row) => row.n !== subject.n || row.op !== '留言')
      }
      s.notes = s.notes.filter((row) => row.n !== subject.n)
      for (const row of s.notes) row.replies = row.replies.filter((r) => r.n !== subject.n)
    } else subject.quiet = d.op === 'mute'
    const label = {
      mute: '暂停社交发言',
      unmute: '恢复社交发言',
      wall: '清理公开留言',
      profile: '重置签名和头像',
    }[d.op]
    subject.mail.unshift('教师操作 · ' + label)
    ;(s.moderation ??= []).unshift({ t, n: subject.n, label })
    s.moderation.length = Math.min(100, s.moderation.length)
    return { ...base, message: label }
  }
  const blocked = (v, w) => !!(v?.blocked?.includes(w?.n) || w?.blocked?.includes(v?.n))
  const userByNum = users.find((v) => v.n === d.to)
  if (a === 'play.block') {
    check(!admin && userByNum && userByNum !== u && typeof d.on === 'boolean')
    const list = new Set(u.blocked || [])
    if (d.on) list.add(d.to)
    else list.delete(d.to)
    u.blocked = [...list]
    return { ...base, message: d.on ? '已屏蔽该同窗' : '已解除屏蔽' }
  }
  if (
    [
      'post',
      'signature',
      'letter',
      'play.avatar',
      'play.broadcast',
      'play.garden',
      'play.emote',
      'agenda',
      'party',
      'play.send',
      'gift',
    ].includes(a)
  )
    check(!u.quiet, '教师已暂停该账号发言')
  if (
    [
      'letter',
      'gift',
      'like',
      'challenge',
      'play.send',
      'play.like',
      'play.garden',
      'play.queue',
      'play.raid',
      'play.visit9',
    ].includes(a) &&
    userByNum
  )
    check(!blocked(u, userByNum), '双方已关闭互动')
  if (a === 'post' && d.id)
    check(!blocked(u, s.users[s.notes.find((v) => v.id === d.id)?.n]), '双方已关闭互动')
  const visibleNotes = (list) =>
    admin
      ? list
      : list
          .filter((v) => !blocked(u, s.users[v.n]))
          .map((v) => ({ ...v, replies: v.replies.filter((r) => !blocked(u, s.users[r.n])) }))
  if (a === 'notes') return { ...base, notes: visibleNotes(s.notes) }
  if (a === 'report')
    return {
      ...base,
      rows: [
        ['学号', '姓名', '昵称', '答题', '正确', '通宝', '本周点数', '积分'],
        ...users.map((x) => [
          x.n,
          x.real,
          x.p.name,
          x.p.count,
          x.p.right,
          x.p.side[0].cash,
          x.points,
          x.p.points,
        ]),
      ],
    }
  if (a === 'storage') {
    return {...base,current:Buffer.byteLength(JSON.stringify(s)),...await tx.storage(),mode}
  }
  if (a === 'board') {
    if (!admin && s.hidden > t) return { ...base, rows: [], hidden: true }
    const { tab = 0, k = 0 } = d
    check(Number.isInteger(tab) && tab >= 0 && tab <= 17 && Number.isInteger(k))
    const rows = users
      .flatMap(({ p: q, n: num }) => {
        const best = tab === 17 ? L.dayBest(q, k) : q.best[k],
          v = L.metrics(q)[tab]
        if (tab >= 16 && !best) return []
        return [
          {
            num,
            name: q.name,
            value: tab < 16 ? v + (tab === 5 ? '%' : '') : best.score + '% · ' + best.time + ' 秒',
            score: tab < 16 ? v : best.score * 1e7 - best.time,
            summary: [q.side[0].xp + q.side[1].xp, q.side[0].rep + q.side[1].rep, q.points],
          },
        ]
      })
      .sort((x, y) => y.score - x.score)
    return { ...base, rows }
  }
  if (a.startsWith('v4.')) {
    check(a !== 'v4.settle')
    const result = await R.handle(async (_, fn) => fn(r), ctx, b)
    sync()
    if (!admin && s.hidden > t) {
      if (a === 'v4.me' && result.forge) result.forge.rows = []
      if (a === 'v4.alchemy') result.rows = []
    }
    if (a === 'v4.me') {
      Object.assign(result, extension(s, u, users, t))
      Society.view(s, u, users, t, result)
      result.suggestions = visibleNotes(s.notes).slice(0, 10)
      result.blocked = u.blocked || []
      result.news = result.news.filter((line) => !blocked(u, s.users[s.speakers?.[line]]))
      if (result.ex.land)
        result.ex.land = {
          ...result.ex.land,
          notes: result.ex.land.notes.filter((row) => !blocked(u, s.users[row.n])),
        }
    }
    if (a === 'v4.draw' || a === 'v4.ten')
      for (const hit of Array.isArray(result) ? result : [result]) {
        if (/^(SSR|SSS)·/.test(hit.item)) Society.broadcast(s, p.name + ' 在万象阁获得了 ' + hit.item)
        ;(u.draws ??= []).unshift({ ...hit, at: t })
        u.draws.splice(100)
      }
    return { ...base, result }
  }
  if (['notes', 'remove', 'adopt'].includes(a)) return { ...base, ...social(s, u, users, a, d, t, text) }
  check(!admin)
  if (a.startsWith('play.')) {
    check(
      (ctx.leisure && !r.policy.paused) || ['play.pass', 'play.avatar', 'play.status'].includes(a),
      '当前未开放休闲功能',
    )
    const result = Society.action(s, u, users, t, a.slice(5), d, text)
    return { ...base, ...result }
  }
  if (a === 'start') {
    check(
      typeof d.req?.type === 'string' &&
        (!d.req.source || (typeof d.req.source === 'string' && d.req.source.length < 80)),
    )

    check(d.req.type !== 'duel')
    if (d.req.type === 'ranked') {
      check(ctx.leisure && !r.policy.paused)
      u.run = {
        ...L.makeRun(p, { type: 'paper', g: 3, n: 10 }),
        id: uid(),
        ranked: true,
        blind: true,
        name: '十题个人挑战',
      }
      return { ...base, run: u.run }
    }
    u.run = {
      ...L.makeRun(p, {
        ...d.req,
        assigned:
          r.policy.bonusDay === day(t) && r.policy.lesson === d.req.i
            ? r.policy.lesson
            : cfg.task
              ? cfg.lesson
              : -1,
      }),
      id: uid(),
    }
    return { ...base, run: u.run }
  }
  if (a === 'finish') {
    if (u.last && u.last.id === d.id) return { ...base, res: u.last.res }
    const run = u.run
    check(run && d.id === run.id && t - run.at < 21600000, '试卷失效')
    const plan = L.planCredit(p, run),
      res = L.finish(run.fun ? structuredClone(p) : p, run, d.answers, d.order)
    if (run.ranked) {
      const old = u.fair
      if (
        old?.week !== week ||
        res.right > old.right ||
        (res.right === old.right && res.time < old.time)
      )
        u.fair = { week, right: res.right, time: res.time }
    }
    if (run.fun) {
      res.money = [0, 0]
      res.credit = [0, 0]
      res.earned = 0
      res.extra = '娱乐练习，不计学业成绩'
      social(s, u, users, 'submit', { res, room: run.room }, t, text)
      u.last = { id: run.id, res }
      delete u.run
      return { ...base, res }
    }
    if (u.date !== day()) {
      u.date = day()
      u.seen = []
      u.short = 0
    }
    let valid = 0,
      dueCorrect = 0
    res.report.forEach((q, i) => {
      if (plan.flags[i].reason) return
      const f = L.factKey(q.key)
      if (q.advanced) dueCorrect++
      if (!u.seen.includes(f)) {
        u.seen.push(f)
        valid++
      }
    })
    if (run.type === 'review' && valid < 4) {
      u.short += valid
      if (u.short >= 4) {
        valid = 4
        u.short -= 4
      }
    }
    const reward = R.finishCredit(r, id, {
      id: run.id,
      at: t,
      valid,
      dueCorrect,
      type: run.type,
      pass: res.pass,
      level: run.i,
      baseCoins: res.money[0] + res.money[1],
    })
    if (reward.extraCoins) prize(p, 0, reward.extraCoins, '指定关双倍')
    if (run.type === 'level' && run.i === 0 && res.pass && valid && !u.crown) {
      u.crown = 'ready'
      res.crown = true
      res.extra += ' · 初学冠可领取'
    }
    u.points += reward.tickets
    payout(u)
    res.extra +=
      '　周进度 ' +
      u.points +
      '/12 · 学习券 +' +
      reward.tickets +
      ' · 星尘 +' +
      reward.dust +
      (reward.extraCoins ? ' · 双倍 +' + reward.extraCoins : '')
    if (valid >= 4) Society.learn(s, u, t)
    practice(s, u, run, res, t)
    if (run.room) social(s, u, users, 'submit', { res, room: run.room }, t, text)
    u.last = { id: run.id, res }
    delete u.run
    return { ...base, res }
  }
  if (a === 'crown') {
    check(u.crown === 'ready', '尚未解锁或已领取')
    u.crown = 'claimed'
    u.layered = true
    u.look ??= [0, 0, 0, 0]
    u.look[1] = 1
    u.mail.unshift('京城第一关 · 初学冠已领取并戴上')
    return base
  }
  if (a === 'study') {
    L.recordStudy(p, d.key, d.answers)
    return base
  }
  if (a === 'act') {
    if (!['intro', 'profile'].includes(d.op)) check(ctx.leisure && !r.policy.paused)
    if (d.op === 'profile') text(d.v.name, 16)
    check(d.op !== 'party')
    const travel = R.ensurePlayer(r, id)
    if (d.op === 'estate' && d.v.action === 'restore' && travel.buffs.travel > t && u.cloth >= 1) {
      u.cloth--
      travel.buffs.travel = t
      prize(p, 0, 18, '逆旅券 · 织锦抵修复费')
    }
    L.apply(p, d.op, d.v)
    const c = s.courts[d.v?.g || 0]
    if (d.op === 'salary' && c.programs[4] > t && p.side[d.v.g].title >= (d.v.g ? 6 : 12)) {
      prize(p, 0, -4, '税')
      r.treasury += 4
    }
    if (d.op === 'estate' && d.v.action === 'restore' && c.programs[5] > t) prize(p, 0, 6, '修复返还')
    return base
  }
  check(a !== 'submit' && ctx.leisure && !r.policy.paused, '当前未开放')
  return { ...base, ...social(s, u, users, a, d, t, text) }
}
function execute(b) {
  return storage.run(async (loaded,tx)=>{
    const s=loaded || initial(),
      before = Object.values(s.users).map((x) => [x, x.p.side[0].cash]),
      t = Date.now()
    upgrade(s)
    const actor = s.sessions[key(b.session)]?.n
    const stamp =
      actor !== undefined &&
      typeof b.requestId === 'string' &&
      /^[a-zA-Z0-9_-]{8,64}$/.test(b.requestId) &&
      ![
        'login',
        'logout',
        'v4.me',
        'v4.alchemy',
        'v4.policy',
        'v4.lots',
        'v4.audit',
        'board',
        'notes',
        'report',
        'ladderReport',
        'storage',
        'rooms',
        'pulse',
        'play.status',
        'homes',
        'election',
        'court',
        'city',
      ].includes(b.action)
        ? actor + ':' + b.requestId
        : null
    const oldRequest = stamp && await tx.receipt(stamp)
    if (oldRequest) {
      check(
        s.sessions[key(b.session)].end > t &&
          oldRequest.digest === key(JSON.stringify([b.action, b.data])),
        '请求编号冲突',
      )
      return {out:JSON.parse(oldRequest.reply)}
    }
    const baseline = funds(s)
    const out = await route(s, b, t, tx)
    account(s, baseline, t, b.action)
    if (out.run?.blind) out.run = { ...out.run, items: out.run.items.map(({ ans, note, ...q }) => q) }
    if (stamp)
      tx.record(
        stamp,
        t,
        key(JSON.stringify([b.action, b.data])),
        JSON.stringify(out),
      )
    for (const [x, old] of before) {
      const v = x.p.side[0].cash
      check(Number.isSafeInteger(v) && v >= 0 && v === x.p.side[1].cash)
      if (v !== old)
        tx.journal(t, x.n, b.action, v - old, v)
    }
    maintain(s, t, (kind, n, row) =>
      tx.archive(t, kind, n, JSON.stringify(row)),
    )
    for (const x of Object.values(s.users)) R.ensurePlayer(s.r, String(x.n)).coins = x.p.side[0].cash
    return {out,state:s}
  },b===timerJob)
}
const timerJob = { action: 'internal.tick' }
let ticking=false
function schedule(){
  if(ticking)return
  ticking=true
  queue=queue.then(()=>execute(timerJob)).catch(()=>console.error('定时结算失败')).finally(()=>{ticking=false})
}
const files = [
  'index.html',
  'teacher-console.html',
  'role0.webp',
  'role1.webp',
  'role2.webp',
  'role3.webp',
  'role4.webp',
  'role5.webp',
  'role6.webp',
  'role7.webp',
  'evo0.webp',
  'evo1.webp',
  'evo2.webp',
  'eastland.webp',
  'westland.webp',
  'rooms.webp',
  'shards.webp',
  'hall.js',
  'campaign.js',
  'tailor.js',
  'companions.js',
  'heritage.js',
  'manor.js',
  'rank.js',
  'bazaar.js',
  'journey.js',
  'journey.css',
  'scene.js',
  'appearance.js',
  'wardrobe.js',
  'realm.js',
  'palace.css',
  'hall.css',
  'ding.webp',
  'cabinet.webp',
  'coin.webp',
  'p01.webp',
  'red.webp',
  'blue.webp',
  'myths.webp',
  'zodiac.webp',
  'jing.webp',
  'west.webp',
]
// Process-local static assets. No account, session or API response is cached here.
const webp = new Map(
  files
    .filter((f) => f.endsWith('.webp'))
    .map((f) => {
      const bytes = readFileSync('public/' + f)
      return [f, { bytes, tag: '"' + createHash('sha256').update(bytes).digest('hex') + '"' }]
    }),
)
const limits = new Map()
setInterval(() => limits.clear(), 60000).unref()
let queue = Promise.resolve()
setInterval(schedule, 30000).unref()
await execute(timerJob)
createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'no-store')
  try {
    const path = req.url.split('?')[0]
    res.setHeader('Referrer-Policy', 'no-referrer')
    if (
      env.FRAME_ORIGIN &&
      /^https:\/\/[a-z0-9.-]+(:[0-9]+)?$/i.test(env.FRAME_ORIGIN) &&
      path !== '/teacher-console.html'
    )
      res.setHeader('Content-Security-Policy', 'frame-ancestors ' + env.FRAME_ORIGIN)
    else res.setHeader('X-Frame-Options', 'DENY')
    if (
      req.method === 'GET' &&
      path.startsWith('/') &&
      files.includes(path === '/' ? 'index.html' : path.slice(1))
    ) {
      const file = path === '/' ? 'index.html' : path.slice(1)
      res.setHeader(
        'Content-Type',
        { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp' }[
          file.split('.').pop()
        ] + '; charset=utf-8',
      )
      const asset = webp.get(file)
      if (asset) {
        res.setHeader('Cache-Control', 'private, max-age=3600')
        res.setHeader('ETag', asset.tag)
        if (req.headers['if-none-match'] === asset.tag) {
          res.writeHead(304)
          return res.end()
        }
        return res.end(asset.bytes)
      }
      return res.end(readFileSync('public/' + file))
    }
    if (
      req.method !== 'POST' ||
      path !== '/api/shitu' ||
      !req.headers['content-type']?.startsWith('application/json')
    ) {
      res.writeHead(404)
      return res.end()
    }
    res.setHeader('Content-Type', 'application/json')
    let raw = ''
    req.setEncoding('utf8')
    for await (const c of req) {
      raw += c
      check(raw.length < 92000)
    }
    const b = JSON.parse(raw)
    check(b && typeof b.action === 'string' && b.action.length < 48)
    const ip = req.socket.remoteAddress + (b.action === 'login' ? 'login' : 'api'),
      count = (limits.get(ip) || 0) + 1
    limits.set(ip, count)
    check(count <= (b.action === 'login' ? 180 : 5000), '请求频繁')
    const job = queue.then(() => execute(b))
    queue = job.catch(() => {})
    res.end(JSON.stringify(await job))
  } catch (e) {
    if (!/[\u4e00-\u9fff]/.test(e.message)) console.error('请求处理失败',e.code||'internal')
    res.end(
      JSON.stringify({ ok: false, error: /^[\u4e00-\u9fff]/.test(e.message) ? e.message : '请求无效' }),
    )
  }
}).listen(Number(env.PORT || 3000), env.HOST || '127.0.0.1')
