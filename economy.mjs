// Standalone synthetic class. Date override only exists inside this test process.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { fresh, makeRun, finish, planCredit, prize } from './server/legacy.mjs'
import { init, ensurePlayer, finishCredit, handle } from './server/core.mjs'
import { tick, learn, action } from './server/society.mjs'
import { practice, social } from './server/world.mjs'
import { clockCN } from './rules40.mjs'
import { account, funds } from './server/accounts.mjs'
const start = Date.parse('2026-02-02T10:00:00+08:00'),
  D = 86400000
let t = start,
  seq = 0
const realTime = Date.now
Date.now = () => t
const s = {
  r: init(),
  seq: 0,
  users: {},
  notes: [],
  rooms: [],
  roles: { 财政: 11, 人事: 22, 商务: 39 },
  jobs: {},
  gifts: [],
  party: [],
  listings: [],
  sales: [],
  courts: [],
}
const profile = (u) => ensurePlayer(s.r, String(u.n))
const roster = Array.from({ length: 50 }, (_, i) => {
  const n = i + 1,
    p = fresh('模拟' + n)
  p.registered = true
  return { p, n, mail: [], group: i < 12 ? 0 : i < 30 ? 1 : i < 44 ? 2 : 3 }
})
const groups = ['低活跃', '中活跃', '高活跃', '第三周加入']
const quant = (arr, k) => {
  const a = arr.slice().sort((a, b) => a - b),
    pos = (a.length - 1) * k
  return +(a[Math.floor(pos)] + (pos % 1) * (a[Math.ceil(pos)] - a[Math.floor(pos)])).toFixed(1)
}
let users = [],
  week,
  totals,
  opening
const weeks = [],
  rounds = { 练习: 0, 到期订正: 0, 炼金: 0, 抽卡: 0, 订单: 0, 工资: 0, 养护: 0, 每日: 0 }
function record(label, fn) {
  const b = funds(s)
  fn()
  account(s, b, t, label)
  const after = funds(s)
  assert.ok(after.treasury >= 0)
  for (const u of users) assert.ok(u.p.side[0].cash === u.p.side[1].cash && u.p.side[0].cash >= 0)
}
async function play(u, kind, data = {}) {
  const q = profile(u),
    b = funds(s)
  q.coins = u.p.side[0].cash
  const ctx = { user: String(u.n), realm: 'demo', classId: 'demo', leisure: true }
  await handle((_, fn) => fn(s.r), ctx, { action: kind, data, requestId: 'sim-' + ++seq })
  if (q.coins !== u.p.side[0].cash) prize(u.p, 0, q.coins - u.p.side[0].cash, '结算')
  account(s, b, t, kind)
}
const apply = (u, a, d = {}) => record(a, () => action(s, u, users, t, a, d, (x) => x))
const cash = (u) => u.p.side[0].cash
for (let day = 0; day < 28; day++) {
  t = start + day * D
  const w = clockCN(t).weekId
  if (week !== w) {
    week = w
    totals = new Map()
    users = day < 14 ? roster.slice(0, 44) : roster
    for (const u of users) {
      u.week = w
      u.income = 0
      s.users[u.n] = u
      totals.set(u.n, 0)
    }
    opening = funds(s).total
  }
  record('每日更新', () => tick(s, users, t))
  const active = users.filter((u) =>
    u.group === 0 ? (day + u.n) % 3 === 0 : u.group === 1 ? (day + u.n) % 7 < 5 : true,
  )
  for (const u of active) {
    const q = profile(u),
      x = q.ex,
      initial = cash(u)
    apply(u, 'daily')
    rounds.每日++
    const quota = [1, 2, 4, 3][u.group]
    for (let j = 0; j < quota; j++) {
      const due = Object.values(u.p.wrong).some((v) => v.due <= t)
      const run = makeRun(
        u.p,
        due && j === 0 ? { type: 'review', g: 3, due: true, n: 6 } : { type: 'paper', g: 3, n: 6 },
      )
      const answers = run.items.map((v, i) => {
        const idx = v.opts.indexOf(v.ans)
        return run.type !== 'review' && (i + day + u.n) % 6 === 0 ? (idx + 1) % v.opts.length : idx
      })
      const plan = planCredit(u.p, run)
      record('有效练习', () => {
        const res = finish(u.p, run, answers)
        const dueCorrect = res.report.filter((k) => k.advanced).length
        let valid = plan.flags.filter((v) => !v.reason).length
        if (run.type === 'review' && valid < 4) {
          u.short = (u.short || 0) + valid
          if (u.short >= 4) {
            valid = 4
            u.short -= 4
          }
        }
        const event = { at: t, id: 'sim-' + ++seq, valid, dueCorrect, type: run.type }
        const bonus = finishCredit(s.r, String(u.n), event)
        assert.deepEqual(finishCredit(s.r, String(u.n), event), bonus)
        if (valid >= 4) {
          learn(s, u, t)
          rounds.练习++
        }
        rounds.到期订正 += dueCorrect
        practice(s, u, run, res, t)
        if (u.reward !== w && valid >= 4) {
          u.reward = w
          prize(u.p, 0, 20, '周奖')
        }
      })
    }
    if (x.today >= 2) apply(u, 'mission')
    for (const i of Season.steps) if (x.season >= i && !x.claims.includes(i)) apply(u, 'season', { i })
    apply(u, 'supplies')
    for (let j = 0; j < Math.min(3, quota); j++) {
      const i = j === 0 ? 0 : (u.n + j + day) % 6
      if (!x.land.stock[i] && x.ap >= 2) apply(u, 'gather', { i })
      if (!x.land.stock[i] || !x.ap) break
      apply(u, 'process', { i })
      apply(u, 'deliver', { i })
      rounds.订单++
    }
    if (Object.values(s.roles).includes(u.n) && s.r.treasury >= 5) {
      record('工资', () => social(s, u, users, 'wage', {}, t, (x) => x))
      rounds.工资++
    }
    totals.set(u.n, totals.get(u.n) + cash(u) - initial)
    if (u.group >= 2 && !x.maintain) {
      apply(u, 'maintenance')
      rounds.养护++
    }
    for (let k = 0; k < Math.min(4, quota); k++) apply(u, 'shop', { item: k === 0 ? '灵果' : '鲜花' })
    if (u.group === 2 && day % 3 === 0) apply(u, 'shop', { item: '传音符' })
    if (q.tickets >= 2) {
      await play(u, 'v4.draw', { pool: day % 2 ? 'hero' : 'gear' })
      rounds.抽卡++
    }
    if (q.dust >= 8) {
      const old = q.dust
      await play(u, 'v4.smelt', { i: 0, slot: '冠', family: '星' })
      assert.ok(q.dust < old)
      rounds.炼金++
    }
    assert.ok(q.tickets >= 0 && q.dust >= 0)
  }
  // Every fourth participant offers one owned item to a different active pupil.
  for (let i = 0; i < active.length - 1; i += 4) {
    const u = active[i],
      other = active[i + 1]
    apply(u, 'list', { item: '灵果', price: 8 })
    const id = s.exchange.at(-1).id
    apply(other, 'trade', { id })
    assert.throws(() => action(s, other, users, t, 'trade', { id }, (x) => x))
  }
  if (day % 7 === 6) {
    const end = funds(s),
      book = s.books[week],
      values = users.map(cash)
    assert.equal(opening + book.created - book.burnt, end.total)
    assert.equal(book.start, opening)
    weeks.push({
      week,
      count: users.length,
      opening,
      created: book.created,
      sink: book.burnt,
      credit: book.credit,
      debit: book.debit,
      treasury: end.treasury,
      volume: book.traded,
      sales: book.sales,
      ending: end.total,
      medianIncome: quant([...totals.values()], 0.5),
      median: quant(values, 0.5),
      p90p10: +(quant(values, 0.9) / quant(values, 0.1)).toFixed(2),
      inventory: users.reduce(
        (n, u) =>
          n + profile(u).bag.length + Object.values(profile(u).ex.bag).reduce((a, b) => a + b, 0),
        0,
      ),
      groups: groups.map((group, i) => {
        const a = users.filter((u) => u.group === i)
        return a.length
          ? {
              group,
              median: quant(a.map(cash), 0.5),
              income: quant(
                a.map((u) => totals.get(u.n)),
                0.5,
              ),
            }
          : null
      }),
    })
  }
}
Date.now = realTime
writeFileSync('proof/economy.json', JSON.stringify({ weeks, rounds }, null, 2))
const lines = [
  '# 虚拟班级四周压力情景',
  '',
  '使用正式的答题计分、每日上限、错题到期判定、工坊、抽取、交易、工资与养护代码。仅在独立进程调整时钟。模拟账号初始各 100 通宝，第三周另有 6 人加入，600 计入该周期初。采用题库抽样，重复运行的结果会略有差异。',
  '',
  '| 周一 | 人数 | 期初 | 新增 | 回收 | 玩家成交额 / 笔 | 入库 | 出库 | 库存物件 | 国库余额 | 期末 | 周收入中位数 | 余额中位数 | P90/P10 |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
  ...weeks.map(
    (v) =>
      '| ' +
      [
        v.week,
        v.count,
        v.opening,
        v.created,
        v.sink,
        v.volume + ' / ' + v.sales,
        v.credit,
        v.debit,
        v.inventory,
        v.treasury,
        v.ending,
        v.medianIncome,
        v.median,
        v.p90p10,
      ].join(' | ') +
      ' |',
  ),
  '',
  '每周期末合计等于期初加新增减回收。总量含所有钱包、国库与在途托管。入库、出库和玩家成交只改变分布。周收入统计练习、周奖、委托、俸禄及活跃奖励，扣除消费前计算，不含转卖回款。库存合计背包装备和道具，未折算为通宝。',
  '',
  '| 参与分组 | 第一周 | 第二周 | 第三周 | 第四周 |',
  '|---|---:|---:|---:|---:|',
  ...groups.map(
    (label, i) =>
      '| ' +
      label +
      ' · 余额中位数 | ' +
      weeks.map((v) => v.groups[i]?.median ?? '未加入').join(' | ') +
      ' |',
  ),
  '',
  '低活跃 12 人每三日一轮，中活跃 18 人每周五天两轮，高活跃 14 人每天四轮，新加入 6 人每天三轮。每天优先做一次到期订正，普通卷约答对五题。每四位活跃者安排一笔 8 通宝的灵果转让，另在单元测试核对高额税费、托管、同价拍卖和议案。没有模拟玩家的真实定价、出价意愿、股价交易或所有历史玩法。',
  '',
  '新玩家可以先领免费水井补给，完成裁缝订单，接着做有效练习与到期订正。优先领周奖和常驻角色，学习获得的券与星尘可直接养成。战力封顶项不再重复投入，公平排位不需要消费。',
  '',
  '该情景只验证有界发放、钱包非负和资金守恒。余额中位数仍在上升，现有消费无法抵消高活跃积累。试班先监测每周净新增和成交价，再决定是否调整可选消费与供给。',
]
writeFileSync('proof/经济模拟.md', lines.join('\n') + '\n')
console.log('PASS 50 synthetic users, four weeks, nonnegative balances and reconciliation', rounds)
