// Persist independent records, but reassemble the RC1 model inside each transaction.
export const groups = ['accounts','wallets','inventory','auctions','orders','sessions']
export function split(state) {
  const { users, sessions, r, ...rest } = structuredClone(state)
  const { players, lots, ...realm } = r
  if (state.schema !== 6 || !users[0] || !r.policy) throw Error('不支持的存档版本')
  const rows = new Map()
  function put(kind,id,obj) {
    const key=kind+':'+id
    if(rows.has(key)) throw Error('重复的存档编号')
    rows.set(key,JSON.stringify(obj))
  }
  for(const [id,u] of Object.entries(users)){
    const [east,west]=u.p.side
    if(String(u.n)!==id || !Number.isSafeInteger(east.cash) || east.cash<0 || east.cash!==west.cash)
      throw Error('账号或余额异常')
    put('wallets',id,east.cash)
    delete east.cash
    delete west.cash
    put('accounts',id,u)
    const player=players['$'+id]
    if(player) delete player.coins
  }
  for(const [kind,data] of Object.entries({inventory:players,auctions:lots,sessions}))
    for(const [id,value] of Object.entries(data))put(kind,id,value)
  const orderKeys={}
  for(const kind of ['listings','sales','exchange']){
    if(!rest[kind])continue
    orderKeys[kind]=rest[kind].map(item=>{
      if(item.id==null)throw Error('订单编号缺失')
      const id=kind+'-'+item.id
      put('orders',id,item)
      return id
    })
    delete rest[kind]
  }
  return {meta:JSON.stringify({rest,realm,orderKeys,lotKeys:Object.keys(lots),playerKeys:Object.keys(players),ids:Object.keys(users)}),rows}
}
export function joinState(meta,rows) {
  const {rest,realm,orderKeys,lotKeys,playerKeys,ids}=JSON.parse(meta)
  const seen=new Set()
  const get=(kind,id)=>{
    const key=kind+':'+id
    if(seen.has(key) || !rows.has(key))throw Error('存档引用缺失或重复')
    seen.add(key)
    return JSON.parse(rows.get(key))
  }
  const build=(kind,keys)=>Object.fromEntries(keys.map(k=>[k,get(kind,k)]))
  const users=build('accounts',ids),players=build('inventory',playerKeys)
  for(const id of ids){
    const balance=get('wallets',id)
    if(!Number.isSafeInteger(balance)||balance<0)throw Error('余额异常')
    const {side}=users[id].p
    side[0].cash=side[1].cash=balance
    if(players['$'+id])players['$'+id].coins=balance
  }
  for(const [kind,keys] of Object.entries(orderKeys)){
    if(!['listings','sales','exchange'].includes(kind))throw Error('订单类型不明')
    rest[kind]=keys.map(k=>{
      const row=get('orders',k)
      if(k!==kind+'-'+row.id)throw Error('订单编号冲突')
      return row
    })
  }
  const sessions=build('sessions',[...rows.keys()].filter(k=>k.startsWith('sessions:')).map(k=>k.slice(9)))
  const lots=build('auctions',lotKeys)
  if(!users[0] || rest.schema!==6 || seen.size!==rows.size ||
     ids.some(k=>String(users[k].n)!==k) ||
     playerKeys.some(k=>!k.startsWith('$')||!Object.hasOwn(users,k.slice(1))) ||
     lotKeys.some(k=>k!=='$'+lots[k].id))
    throw Error('存档版本、编号或分表关联异常')
  return {...rest,sessions,users,r:{...realm,players,lots}}
}
