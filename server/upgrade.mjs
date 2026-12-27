import '../public/realm.js'
import '../public/campaign.js'
const item = (v) => (typeof v === 'string' ? v.replace(/^SR·/, 'SSS·').replace(/^E·/, 'D·') : v)
// Migrate live ownership only. Receipts, journals, closed lots and past draws retain their original labels.
export const supportedVersion = v => v === undefined || [3, 4, 5, 6].includes(v)
export function upgrade(s) {
  if (!supportedVersion(s.schema)) throw Error('无法识别数据库版本')
  if (s.schema === 6) return
  if (!s.schema || s.schema < 4) upgrade4(s)
  for (const q of Object.values(s.r.players)) if (q.ex) Voyage.init(q.ex)
  s.schema = 6
}
function upgrade4(s) {
  // Alpha 3 omitted the property for classes that left the switch off.
  if (s.r.policy) s.r.policy.personal ??= false
  for (const p of Object.values(s.r.players)) {
    for (const k of ['bag', 'gear']) p[k] = p[k].map(item)
    p.sealed = item(p.sealed)
    if (p.fragments) {
      const f = {}
      for (const [k, n] of Object.entries(p.fragments)) f[item(k)] = (f[item(k)] || 0) + n
      p.fragments = f
    }
  }
  for (const u of Object.values(s.users)) if (u.skin) u.skin = u.skin.map(item)
  for (const x of [...Object.values(s.r.lots), ...(s.exchange || [])])
    if (x.status !== 'closed') x.item = item(x.item)
  s.schema = 4
}
