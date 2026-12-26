// 4.0 规则草案。纯计算函数，可信时间、权限、账户和原子结算由服务端负责。
export const weekThresholds = [1, 3, 6, 9, 12]
export function clockCN(ms) {
  const d = new Date(ms + 28800000),
    dow = (d.getUTCDay() + 6) % 7
  const minute = d.getUTCHours() * 60 + d.getUTCMinutes()
  d.setUTCDate(d.getUTCDate() - dow)
  return {
    weekId: d.toISOString().slice(0, 10),
    dow,
    minute,
    auction: dow === 2 && minute >= 1320 && minute < 1350,
  }
}
function amount(n) {
  if (!Number.isSafeInteger(n) || n < 0) throw Error('需要非负整数')
  return n
}
export function scale(active) {
  amount(active)
  return {
    seats: active,
    lots: Math.max(12, Math.ceil(active * 0.24)),
    places: active,
    partyLimit: Math.max(3, Math.ceil(active * 0.3)),
    caretaker: active < 5,
  }
}
export function taxToDate(income, rates = [5, 10, 15, 20]) {
  amount(income)
  if (
    rates.length !== 4 ||
    rates.some((v, i) => !Number.isInteger(v) || v < 3 || v > 22 || (i && v < rates[i - 1]))
  )
    throw Error('税率超出许可范围')
  const starts = [1000, 2000, 4000, 7000]
  return Math.floor(
    starts.reduce(
      (s, b, i) => s + Math.max(0, Math.min(income, starts[i + 1] ?? income) - b) * rates[i],
      0,
    ) / 100,
  )
}
export function taxIncrement(before, gain, rates) {
  return taxToDate(amount(before) + amount(gain), rates) - taxToDate(before, rates)
}
export function progress(validRounds) {
  const points = validRounds.reduce((s, n) => s + Math.min(4, amount(n)), 0)
  return { points, tier: weekThresholds.filter((t) => points >= t).length }
}
export function promotePurchase(price, rate) {
  amount(price)
  if (![2, 3, 4, 5].includes(rate)) throw Error('费率无效')
  const fee = Math.floor((price * rate) / 100)
  return { buyerDebit: price, sellerCredit: price - fee, treasuryCredit: fee }
}
export function auctionTimes(policy, t) {
  const base = Date.parse(clockCN(t).weekId + 'T00:00:00+08:00')
  const minute =
    t < (policy.effectiveAuction || 0) ? (policy.previousMinute ?? 1320) : (policy.auctionMinute ?? 1320)
  const live = base + (2880 + minute) * 60000
  return { minute, live, end: live + 1800000, start: base + 42 * 3600000 }
}
