import { clockCN } from '../rules40.mjs'
export function sale(s, t, kind, item, price, fee, buyer, seller) {
  const history = (s.deals ??= [])
  history.unshift({ at: t, kind, item, price, fee, buyer: Number(buyer), seller: Number(seller) || 0 })
  history.length = Math.min(300, history.length)
}
export function funds(s) {
  let escrow = 0
  for (const l of Object.values(s.r.lots))
    if (l.status === 'open')
      for (const [id, n] of Object.entries(l.bids)) escrow += n + (l.reserves?.[id] || 0)
  if (s.seatClosed !== s.budgetWeek) for (const r of s.reservations || []) escrow += r.price
  for (const g of s.gifts || []) if (!g.closed && !g.accepted) escrow += g.amount
  for (const o of s.sales || []) if (!o.done) escrow += o.price
  const wallets = Object.values(s.users).reduce((sum, x) => sum + x.p.side[0].cash, 0)
  return {
    escrow,
    wallets,
    treasury: s.r.treasury,
    total: wallets + escrow + s.r.treasury,
    latest: s.deals?.[0],
  }
}
export function account(s, before, t, action) {
  const after = funds(s),
    delta = after.total - before.total,
    treasury = after.treasury - before.treasury
  if (!Number.isSafeInteger(after.total) || after.treasury < 0 || after.escrow < 0)
    throw Error('资金核算异常')
  if (!delta && !treasury && after.latest === before.latest && before.escrow === after.escrow) return
  const w = clockCN(t).weekId,
    books = (s.books ??= {}),
    row = (books[w] ??= {
      created: 0,
      burnt: 0,
      credit: 0,
      debit: 0,
      traded: 0,
      sales: 0,
      start: before.total,
      entries: [],
    })
  row.created += Math.max(delta, 0)
  row.burnt += Math.max(-delta, 0)
  row.credit += Math.max(treasury, 0)
  row.debit += Math.max(-treasury, 0)
  for (const d of s.deals || []) {
    if (d === before.latest) break
    if (d.seller) {
      row.traded += d.price
      row.sales++
    }
  }
  row.end = after.total
  row.escrow = after.escrow
  row.entries.unshift({ t, action, delta, treasury, escrow: after.escrow - before.escrow })
  row.entries.length = Math.min(100, row.entries.length)
  for (const old of Object.keys(books).sort().slice(0, -16)) delete books[old]
}
export function trace(s, t, what, amount = 0) {
  const audit = (s.minutes ??= [])
  audit.unshift({ t, what, amount })
  audit.length = Math.min(audit.length, 120)
}
