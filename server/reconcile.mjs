// Offline checks. Errors deliberately contain field labels and row numbers only.
import { isDeepStrictEqual } from 'node:util'
import { createHash } from 'node:crypto'
import { funds } from './accounts.mjs'
import { split, joinState } from './parts.mjs'
import { upgrade, supportedVersion } from './upgrade.mjs'
import { ensurePlayer } from './core.mjs'

const object = x => x !== null && typeof x === 'object' && !Array.isArray(x)
const natural = x => Number.isSafeInteger(x) && x >= 0
const normalized = k => typeof k === 'string' ? k.replace(/^E·/, 'D·').replace(/^SR·/, 'SSS·') : k
export const hash = bytes => createHash('sha256').update(bytes).digest('hex')
export const historyFields = {
  journal: ['at','uid','action','delta','balance'],
  archive: ['at','kind','uid','body'],
  receipts: ['ref','at','digest','reply'],
}
export class Conflict extends Error {
  constructor(...issues) {
    super('存档冲突')
    this.issues = issues
  }
}
export function requireMatch(ok, message) {
  if (!ok) throw new Conflict(message)
}
export function failSafely(e) {
  const issues = e instanceof Conflict ? e.issues : [
    ({ EEXIST: '目标已存在', ENOENT: '文件不存在', EACCES: '无权限', '42P06': '目标 schema 已存在',
      '42P01': '未初始化或缺表', '23505': '记录编号冲突', 'ENOSPC': '磁盘空间不足' })[e.code]
      || '格式、校验或连接异常，请核对源文件和私有数据库设置',
  ]
  console.error(JSON.stringify({ok:false, issues}, null, 2))
  process.exitCode = 1
}

// pg returns int8 values as strings. Convert only known decimal columns, without coercing null.
export function historyRows(copy, kind) {
  const fields = historyFields[kind]
  if (!Object.hasOwn(copy,kind)) return []
  requireMatch(Array.isArray(copy[kind]), kind+' 不是记录列表')
  const refs = new Set()
  return copy[kind].map((row,i) => {
    const ok = valid => requireMatch(valid, kind+' 第 '+(i+1)+' 条字段、格式或编号异常')
    ok(object(row) && Object.keys(row).length === fields.length)
    const record = {}
    for (const k of fields) {
      let v = row[k]
      if (['at','uid','delta','balance'].includes(k)) {
        if (typeof v === 'string' && /^-?\d+$/.test(v)) v = Number(v)
        ok(k === 'delta' ? Number.isSafeInteger(v) : natural(v))
      } else ok(typeof v === 'string' && v.length > 0)
      record[k] = v
    }
    if (kind === 'receipts') {
      ok(!refs.has(row.ref))
      refs.add(row.ref)
    }
    return record
  })
}

// A table has no implicit row order. Compare all fields and multiplicities, including equal timestamps.
export function compareCopies(expected, actual) {
  requireMatch(isDeepStrictEqual(expected.state, actual.state),'读回状态不一致，禁止切换')
  for (const kind of Object.keys(historyFields)) {
    const digests = copy => historyRows(copy,kind).map(r => hash(JSON.stringify(r))).sort()
    requireMatch(isDeepStrictEqual(digests(expected),digests(actual)),kind+' 逐条对账失败')
  }
}

// Report gaps without echoing source values, unknown keys, names, passwords or login codes.
export function jsonGaps(value) {
  const s = object(value?.state) ? value.state : value
  const required = {
    'schema': s?.schema !== undefined && supportedVersion(s.schema),
    'users[0] 教师': s?.users?.[0]?.n === 0,
    'users[n].n 账号索引': object(s?.users) && Object.entries(s.users).every(([k,u])=>String(u?.n)===k),
    'users[n].p.side 双城钱包': object(s?.users) && Object.values(s.users).every(u=>u?.p?.side?.length===2),
    'users[n].p.wrong 错题记录': object(s?.users) && Object.values(s.users).every(u=>object(u?.p?.wrong)),
    'next 账号序号': natural(s?.next),
    'cfg 班级配置': object(s?.cfg),
    'roles/jobs 官职': object(s?.roles) && object(s?.jobs),
    'r.players 资产归属与服饰': object(s?.r?.players),
    'r.policy 政策': object(s?.r?.policy),
    'r.treasury 国库': natural(s?.r?.treasury),
    'r.lots 竞价与预留税': object(s?.r?.lots),
    'listings/sales/exchange 交易与托管': [s?.listings,s?.sales,s?.exchange].every(Array.isArray),
    'journal/receipts/archive 流水、回执与归档': Object.keys(historyFields).every(k=>Array.isArray(value?.[k])),
  }
  return {
    format:'未知 JSON / HY4 待确认', writable:false,
    missing:Object.keys(required).filter(k=>!required[k]),
    hints:['wallet','r3','paidR3'].filter(k=>object(s?.[k])),
    reason:'未提供原后端字段契约，不能仅凭字段相似自动迁移。请核对匿名字段表及身份、资产与交易关联规则。',
  }
}

export function inspect(copy) {
  const s = copy?.state, r=s?.r
  requireMatch(object(s) && supportedVersion(s.schema), '不支持的存档版本')
  requireMatch(object(s.users) && s.users[0]?.n===0 && object(r?.policy) && object(r.players) &&
    object(r.lots) && object(s.cfg) && object(s.sessions), '班级或交易结构缺失')
  const errors = []
  const check = (ok, field) => {if(!ok && errors.length<40) errors.push(field)}
  const account = key => (typeof key === 'number' || typeof key === 'string') && Object.hasOwn(s.users,key)
  const codes = new Set(), accounts=[]
  const version = s.schema ?? 0
  check(natural(r.treasury), '国库余额')
  check(natural(s.next) && s.next>Math.max(...Object.keys(s.users).map(Number)), 'next 可能覆盖原账号')
  check(natural(s.seq), '业务流水号 seq')
  for (const [id,u] of Object.entries(s.users)) {
    const label='账号序位 '+(accounts.length+1)+' '
    requireMatch(natural(u?.n) && String(u.n) === id, label+'学号与主键不一致')
    if (u.merged != null) check(account(u.merged) && u.merged!==u.n && !u.code, label+'合并目标')
    else if (u.n) {
      check(typeof u.code==='string' && /^[a-f\d]{64}$/.test(u.code) && !codes.has(u.code) && !s.revoked?.[u.code], label+'登录码摘要冲突或缺失')
      codes.add(u.code)
    }
    const p=u.p, q=r.players['$'+id]
    requireMatch(Array.isArray(p?.side) && p.side.length===2 && object(p.wrong) && object(p.best), label+'双城、错题或学习进度缺失')
    const cash=p.side[0]?.cash
    check(natural(cash) && p.side[1]?.cash===cash,label+'双城余额不一致或无效')
    check(p.side.every(v=>Array.isArray(v?.hues)),label+'服装颜色索引')
    // A ticket, item, or balance must never be reconstructed from zero just to make a broken record fit.
    if (q || version>=4) {
      requireMatch(Array.isArray(q?.bag) && Array.isArray(q.gear),label+'背包或装备缺失')
      check(q.coins===cash, label+'角色钱包与通宝不一致')
      check(q.bag.every(k=>typeof k==='string') && q.gear.every(k=>q.bag.includes(k)),label+'装备归属')
      if (u.skin!=null) check(Array.isArray(u.skin) && u.skin.every(k=>q.bag.includes(k)),label+'幻化归属')
      for (const v of [q.dust,q.tickets,q.streakLow,u.cloth,u.fiber])
        if (v!==undefined) check(natural(v),label+'物品数量')
      for (const counts of [q.fragments,q.cards,q.ex?.bag]) if (counts!=null)
        check(object(counts) && Object.values(counts).every(natural),label+'碎片、卡片或道具数量')
    }
    accounts.push({id:u.n, target:u.n, cash, bag:q?.bag.length||0, gear:q?.gear.length||0,
      wrong:Object.keys(p.wrong).length, tickets:q?.tickets||0})
  }
  for(const [id,q] of Object.entries(r.players))
    check(id.startsWith('$') && account(id.slice(1)) && object(q), '无主玩家资产')
  check(!s.pm || account(s.pm),'首相')
  for (const n of [...Object.values(s.roles||{}), ...Object.keys(s.jobs||{}),
    ...(s.courts||[]).flatMap(c=>Object.values(c?.offices||{})), ...(s.seats||[])])
    if(n!=null) check(account(n),'官职或席位归属')
  const ids = new Set()
  const orders={listings:['owner'],sales:['owner','buyer'],exchange:['n'],gifts:['from','to'],reservations:['n']}
  const count = {}
  for(const [kind,keys] of Object.entries(orders)) {
    const list=s[kind] ?? []
    requireMatch(Array.isArray(list),kind+' 格式')
    count[kind]=list.length
    for (const [i,o] of list.entries()) {
      const label=kind+' 第 '+(i+1)+' 条'
      requireMatch(object(o),label+' 无效')
      if(kind!=='reservations') {
        check(natural(o.id) && o.id<=s.seq && !ids.has(o.id),label+' 编号冲突')
        ids.add(o.id)
      }
      check(keys.every(k=>account(o[k])),label+' 无主订单')
      check(natural(kind==='gifts'?o.amount:o.price),label+' 价格')
    }
  }
  for(const [key,l] of Object.entries(r.lots)) {
    requireMatch(object(l) && key==='$'+l.id && object(l.bids) && ['open','closed'].includes(l.status),'拍品编号或状态')
    check(l.owner==null || account(l.owner),'拍品归属')
    for(const [bid,v] of Object.entries(l.bids)) {
      check(Object.hasOwn(r.players,bid) && natural(v),'竞价人或托管金额')
      if(l.reserves) check(natural(l.reserves[bid]) && natural(l.rates?.[bid]),'预留税或税率缺失')
    }
    check(Object.keys(l.reserves||{}).every(bid=>Object.hasOwn(l.bids,bid)),'无主预留税')
  }
  const logs={}
  for(const kind of Object.keys(historyFields)) {
    const rows=historyRows(copy,kind)
    logs[kind]=rows.length
    check(rows.every(row=>account(kind==='receipts'?row.ref.split(':')[0]:row.uid)),kind+' 无主记录')
  }
  if(errors.length) throw new Conflict(...errors)
  const {treasury,wallets,escrow,total}=funds(s)
  requireMatch([treasury,wallets,escrow,total].every(natural),'资金汇总溢出或为负')
  return {schema:s.schema??'Alpha 无版本号', accounts, money:{treasury,wallets,escrow,total},
    orders:{...count,lots:Object.keys(r.lots).length},logs, sessions:Object.keys(s.sessions).length}
}

// Check transformation independently from the upgrade implementation. Fields outside this allowlist
// (including future extension data) have to survive unchanged.
function projectOld(state) {
  const s = structuredClone(state)
  s.sessions={}
  if ((s.schema??0)<4) {
    s.r.policy.personal ??= false
    for (const p of Object.values(s.r.players)) {
      p.gear=p.gear.map(normalized)
      p.bag=p.bag.map(normalized)
      if (p.sealed) p.sealed=normalized(p.sealed)
      if(p.fragments) {
        const m=new Map()
        for(const [k,v] of Object.entries(p.fragments)) m.set(normalized(k),v+(m.get(normalized(k))||0))
        p.fragments=Object.fromEntries(m)
      }
    }
    for(const u of Object.values(s.users)) if(u.skin) u.skin=u.skin.map(normalized)
    for(const row of [...Object.values(s.r.lots),...(s.exchange||[])]) if(row.status!=='closed' && row.item)
      row.item=normalized(row.item)
  }
  if(s.schema!==6) for(const q of Object.values(s.r.players)) {
    if(q.ex && !q.ex.petBook) {
      const x=q.ex
      x.legacyPet={active:x.pet,bond:x.bond||0,dye:!!x.dye}
      x.petBook = Object.fromEntries(Voyage.ids.map(id=>[id,{bond:id===Voyage.petId(x.pet)?x.bond||0:0,dye:!!x.dye}]))
    }
  }
  for(const user of Object.values(s.users)) if(!s.r.players['$'+user.n])
    ensurePlayer(s.r,String(user.n)).coins=user.p.side[0].cash
  s.schema=6
  return s
}
export function prepareCopy(source) {
  const before = inspect(source)
  const s=structuredClone(source.state)
  s.sessions={}
  upgrade(s)
  for(const u of Object.values(s.users)) ensurePlayer(s.r,String(u.n)).coins=u.p.side[0].cash
  const state=JSON.parse(JSON.stringify(s))
  const copy={...source,state}
  const report=inspect(copy)
  const expected=JSON.parse(JSON.stringify(projectOld(source.state)))
  requireMatch(isDeepStrictEqual(expected,state),'旧档映射之外的资产变化')
  requireMatch(isDeepStrictEqual(before.money,report.money),'资金对账失败')
  const {meta,rows}=split(state)
  requireMatch(isDeepStrictEqual(joinState(meta,rows),state),'分表重组对账失败')
  return {copy,report:{...report,sourceSchema:before.schema,clearedSessions:before.sessions}}
}
