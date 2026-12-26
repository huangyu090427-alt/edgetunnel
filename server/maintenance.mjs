import { day, dayBest, prize } from './legacy.mjs'
import { clockCN } from '../rules40.mjs'
const D = 86400000
export function rankPay(s, users, t) {
  const today = day(t),
    week = clockCN(t).weekId
  for (const [key, id, limit] of [
    ['rankDay', today, 5],
    ['rankWeek', week, 3],
  ]) {
    if (s[key] === id) continue
    if (s[key])
      for (let i = 0; i < 24; i++) {
        const rows = users
          .map((u) => ({ u, b: key === 'rankDay' ? dayBest(u.p, i, s[key]) : u.p.best[i] }))
          .filter((x) => x.b?.stars)
          .sort((a, b) => b.b.score - a.b.score || a.b.time - b.b.time || a.u.n - b.u.n)
          .slice(0, limit)
        rows.forEach(({ u }, j) => {
          const value = (limit - j) * (limit === 5 ? 1 : 2),
            label =
              '第 ' + (i + 1) + ' 关' + (limit === 5 ? '日榜' : '历史榜周奖') + '第 ' + (j + 1) + ' 名'
          prize(u.p, 0, value, label)
          u.mail.unshift(label + ' · ' + value + ' 通宝')
        })
      }
    s[key] = id
  }
}
export function maintain(s, t, store) {
  const r = s.r
  for (const u of Object.values(s.users)) {
    for (const [k, max] of [
      ['mail', 200],
      ['history', 26],
    ])
      if (u[k]?.length > max) store(k, u.n, u[k].splice(k === 'mail' ? max : 0, u[k].length - max))
  }
  if (s.pruned === day(t)) return
  s.pruned = day(t)
  function prune(obj, kind, age, n = 0) {
    for (const [k, v] of Object.entries(obj || {})) {
      if (!v.at) v.at = t
      if (v.at < t - age * D) {
        store(kind, n, [k, v])
        delete obj[k]
      }
    }
  }
  prune(r.dedup, 'dedup', 2)
  for (const [uid, p] of Object.entries(r.players)) prune(p.awards, 'awards', 14, Number(uid.slice(1)))
  for (const [k, v] of Object.entries(r.lots))
    if (v.status === 'closed' && v.end < t - 28 * D) {
      store('lot', 0, v)
      delete r.lots[k]
    }
  for (const k of ['sales', 'gifts', 'auditCases'])
    s[k] = (s[k] || []).filter((o) => {
      if (!(o.done || o.closed)) return true
      o.closedAt ??= t
      if (o.closedAt > t - 28 * D) return true
      store(k, 0, o)
      return false
    })
}
