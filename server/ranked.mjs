// Server-only option mapping. Opaque IDs are persisted before clients see their first question.
import { randomUUID, randomInt } from 'node:crypto'
import { makeRun } from './legacy.mjs'
import { clockCN } from '../rules40.mjs'
const shuffle = (a) => {
  for (let i = a.length - 1; i; i--) {
    const j = randomInt(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export function ballot(items, ids, modern) {
  if (!modern) return null
  return Object.fromEntries(
    ids.map((n, p) => [
      n,
      items.map((q, i) => {
        const refs = q.opts.map((_, j) => j)
        const order = p === 0 ? refs : [...refs.slice(1), 0]
        if (p === 1 && order.length > 2) order.splice(1, order.length - 1, ...shuffle(order.slice(1)))
        return order.map((j) => ({ ref: randomUUID(), j }))
      }),
    ]),
  )
}
export function publicQuiz(m, n) {
  return m.questions.map(({ ask, opts }, i) => {
    const map = m.maps?.[n][i]
    return map ? { ask, opts: map.map((v) => opts[v.j]), ids: map.map((v) => v.ref) } : { ask, opts }
  })
}
export function position(m, n, i, id) {
  const k = m.maps ? m.maps[n]?.[i]?.find((v) => v.ref === id)?.j : id
  return Number.isInteger(k) && k >= 0 && k < m.questions[i]?.opts.length ? k : -1
}
export function grade(m, n, answers) {
  return m.questions.filter((q, i) => q.opts[position(m, n, i, answers[i])] === q.ans).length
}
export function matchQueue(s, t, X) {
  const w = clockCN(t).weekId
  s.waiting ??= s.queue ? [{ ...s.queue, start: s.queue.end - 60000 }] : []
  s.queue = null
  s.waiting = s.waiting.filter(
    (a) => a.end > t && s.users[a.n] && (!a.week || a.week === w) && (!s.live[a.n] || s.live[a.n].over),
  )
  const rating = (a) => X(s, s.users[a.n]).rating
  for (let i = 0; i < s.waiting.length; i++) {
    const a = s.waiting[i]
    let k = -1,
      min = Infinity
    for (let j = i + 1; j < s.waiting.length; j++) {
      const b = s.waiting[j],
        wait = t - Math.min(a.start, b.start),
        diff = Math.abs(rating(a) - rating(b))
      if (s.users[a.n].blocked?.includes(b.n) || s.users[b.n].blocked?.includes(a.n)) continue
      if ((a.to && a.to !== b.n) || (b.to && b.to !== a.n) || a.n === b.n || a.modern !== b.modern)
        continue
      if (!a.to && !b.to && diff > (wait >= 40000 ? Infinity : wait >= 20000 ? 350 : 125)) continue
      if (diff < min) {
        k = j
        min = diff
      }
    }
    if (k < 0) continue
    const b = s.waiting[k],
      ids = [a.n, b.n],
      questions = makeRun(s.users[a.n].p, { type: 'duel', g: 3 }).items
    const m = {
      ids,
      questions,
      week: w,
      id: ++s.seq,
      end: t + 30000,
      ready: {},
      saved: {},
      submit: {},
      emote: {},
      maps: ballot(questions, ids, a.modern || b.modern),
    }
    s.live[a.n] = s.live[b.n] = m
    s.waiting.splice(k, 1)
    s.waiting.splice(i--, 1)
  }
}
