const student = 1
const demo = {
  n:1,
  deals:[],blocked:[],marketFee:3,
  roleNames: ['人事', '财政', '商务', '议长', '党鞭'],
  week: '2026-01-05',
  personal: true,
  low: 0,
  forge: { top: [], featured: ShuRules.featured('2026-01-05') },
  points: 7,
  tickets: 120,

  dust: 148,
  goods: { 展柜饰品: 1, 可选配饰券: 2, 染料: 2, 兑换碎片: 3 },
  history: [['上周', 10]],
  lesson: 0,
  remaining: 12,
  bonus: { rate: 120, dust: 125, discount: 0 },
  bag: ['S·星·冠', 'A·星·衣', 'S·匠·履', 'A·商·佩', 'SSS·商·衣', 'S·匠·佩'],
  gear: ['S·星·冠', 'A·星·衣', 'S·匠·履'],
  skills: ['bless', 'lens'],
  cards: { bless: 2, lens: 2, forge: 1 },
  buffs: {},
  draws: [],
  citizens: ['云舟', '知秋', '长安', '明远'].map((name, i) => ({
    name,
    n: i + 1,
    pet: i,
    points: [7, 10, 9, 6][i],
    signature: ['以史为镜', '山河入卷', '温故知新', ''][i],
    look: [i % 2, i % 2, i >> 1, 0],
    power: 450 - i * 33,
    fair: { right: 9 - i, time: 37 + i },
  })),
  ascend: 1,
  suggestions: [{ id: 1, name: '知秋', text: '想在展馆里看到更多青铜器。', likes: [2, 3] }],
  fiber: 8,
  cloth: 3,
  fee: 3,
  market: true,
  income: 80,
  listings: [
    { id: 2, price: 18, owner: 2 },
    { id: 3, price: 21, owner: 3 },
  ],
  sales: [],
  lots: ['S·星·履', 'SSS·匠·衣', 'A·商·冠', 'S·匠·佩'].map((item, i) => ({
    id: i + 1,
    item,
    min: 10 + i * 5,
    fee: 3,
    bidders: i + 2,
    myBid: 0,
    start: 0,
  })),
  roles: { 人事: 2, 财政: 3, 商务: 4 },
  pm: 2,
  member: true,
  count: 26,
  treasury: 620,
  motion: { id: 1, fee: 4 },
  gifts: [{ id: 1, from: 3, to: 1, amount: 10 }],
  mail: [
    '欢迎体验史途 4.0。此处为离线示例，刷新页面即可重置。',
    '周卷六点奖励 · 兑换碎片已到账',
    '同窗知秋送来了一朵鲜花。',
  ],
}
demo.ex = ShuRules.fresh()
demo.ex.heroes = { 0:2, 1:3, 2:1, 3:3 }
demo.ex.layered = true
demo.ex.skins = [0, 1, 2, 3]
demo.news = ['云舟在万象阁招募了「沈砚」']
demo.ex.stats = ShuRules.stats(p, demo, demo.ex, Date.now())
Object.assign(demo, {
  levy: 4,
  spent: 0,
  policies: [],
  cases: [],
  rates: [5, 10, 15, 20],
  salary: 5,
  seat: 0,
  exchange: [
    { id: 7, n: 2, item: 'SSS·星·冠', price: 140 },
    { id: 8, n: 3, item: '飞龙', price: 110 },
  ],
})
Object.assign(demo.ex, {
  today: 3,ap:12,permits:7,journeyRounds:12,
  claims: [],
  season: 17,
  buy: {},
  materials: 12,
  bag: { 灵果: 3, 传音符: 1, 鲜花: 1, 青龙: 1, 云锦鞍: 1 },
})
demo.suggestions[0].replies = []
demo.citizens.forEach((v, i) =>
  Object.assign(v, {
    level: i + 2,
    restored: [0, 1, 2],
    hero: i,
    outfit: i,
    petName: ['兔', '青龙', '朱雀', '飞龙'][i],
    likes: [4, 5, 1],
    rating: 1120 - i * 64,
    favor: 3,
  }),
)
demo.ex.holdings = [0, 0, 0]
demo.quotes = [32, 45, 60]
demo.chart = [{ prices: [29, 47, 58] }, { prices: demo.quotes }]
demo.citizens[1].contest = true
for (const v of demo.citizens.slice(1)) {
 const profile=ShuRules.fresh()
 Voyage.setup(profile,p,demo)
 Object.assign(v, {frames:[v.n-1,null,null],viewLog:[],land:profile.land,grounds:profile.land.maps,estateRank:1,estateLikes:0})
}
window.demoCredit=(run,result)=>{
 const x=demo.ex
 Voyage.setup(x,p,demo)
 if(!Number.isInteger(result.used)||result.used<4||x.today>=4)return
 x.today++
 x.season=Math.min(28,x.season+1)
 demo.tickets++
 demo.dust+=3
 const award=(v,w)=>prize(p,0,v,w)
 if(x.debt){const bill=Math.min(p.side[0].cash,x.debt,5);award(-bill,'预支还款');x.debt-=bill}
 if(x.maintain)award(2,'养护参观收入')
 Voyage.study(x,demo,demo,award)
 const bonus=Number(x.heroes[x.hero]>=3)
 if(x.hero===0)award(2+bonus,'沈砚 · 临卷')
 if(x.hero===1)demo.dust+=1+bonus
 if(x.hero===2)demo.fiber+=1+bonus
}
let nextId = 10
async function api(a, d = {}) {
  const x = demo,
    c = d.card,
    fee = (v) => {
      if (!Number.isInteger(v) || v <= 0 || v > p.side[0].cash) throw Error('请检查价格和余额')
      prize(p, 0, -v, '体验')
    },
    sale = x.sales.find((z) => z.id === d.id),
    listing = x.listings.find((z) => z.id === d.id)
  const ex = x.ex,
    other = x.citizens.find((z) => z.n === d.to),
    k = d.item
  if(x.blocked.includes(d.to)&&['play.send','play.garden','letter','play.like','play.visit9'].includes(a))throw Error('双方已关闭互动')
  const store = () => ({ message: '已更新离线体验' })
  Voyage.setup(ex,p,x)
  if(!ex.preview8){ex.preview8=true;ex.petBook.rabbit.xp=9}
  if(a.startsWith('play.')&&Voyage.commands.includes(a.slice(5)))return {message:Voyage.apply(a.slice(5),d,ex,x,p,Date.now(),(v,w)=>prize(p,0,v,w),{offline:true,u:x,other,target:other&&other!==x.citizens[0]?other:null,text:(s,n)=>String(s).slice(0,n)})}
  switch (a) {
    case 'play.decorate':
      if(k!=='展柜饰品')ex.layered = true
      x.goods[['裙摆', '耳饰', '团扇'].includes(k) ? '可选配饰券' : k]--
      ;(ex.decor ??= []).push(k)
      if(x.studio && k!=='展柜饰品') x.studio[{'裙摆':1,'耳饰':2,'团扇':3}[k]||4]=1
      return store()
    case 'v4.redeem':
      if (x.fragments?.[d.fragment] >= 3) {
        x.fragments[d.fragment] -= 3
        x.bag.push(d.fragment.replace('·', '·' + d.family + '·'))
      }
      return store()
    case 'v4.smelt': {
      const r = S.furnaces[d.i],
        f = (x.forge ??= { top: [] }),
        ok = Math.random() * 100 < r.chance,
        g = ok ? r.win : r.fail,
        item = [g, d.family, d.slot].join('·'),
        dust = x.bag.includes(item) ? S.refund(g, x.bonus.dust, r.cost) : 0
      if (x.dust < r.cost) throw Error('星尘不足')
      x.dust -= r.cost - dust
      if (!dust) x.bag.push(item)
      f.last = { item, dust, net: r.cost - dust, ok, score: S.forgeScore(x.week, d.i, ok) }
      f.top = [...f.top, f.last.score].sort((a, b) => b - a).slice(0, 5)
      f.rows = [{ n: 1, rank: 1, score: f.top.reduce((a, b) => a + b, 0) }]
      return { result: f.last }
    }
    case 'play.avatar':
      ex.avatar = d.png
      return store()
    case 'letter':
      if(!other||other.n===1||!d.text.trim())throw Error('请选择同窗并输入信件')
      x.mail.unshift('离线寄件给'+other.name+' · '+d.text.slice(0,140))
      return {message:'已保存离线寄件，未发送到网络'}
    case 'consign':
      if(!x.bag.includes(k)||x.gear.includes(k)||!Number.isInteger(d.price)||d.price<1||d.price>1000000)throw Error('请检查藏品和底价')
      x.bag.splice(x.bag.indexOf(k),1)
      x.skin=x.skin?.filter(v=>v!==k)
      x.lots.push({id:++nextId,owner:'1',item:k,min:d.price,fee:Math.max(2,x.fee-x.bonus.discount),bidders:0,myBid:0,start:0})
      return {message:'离线寄售已锁定，仅演示挂牌'}
    case 'play.stock':
      if(!d.buy&&!ex.holdings[d.i])throw Error('没有可用持仓')
      if (d.buy) {
        fee(x.quotes[d.i])
        ex.holdings[d.i]++
      } else {
        ex.holdings[d.i]--
        prize(p, 0, x.quotes[d.i] - 1, '卖出')
      }
      return store()
    case 'play.advance':
      if(ex.debt||ex.borrowed||!ex.today)throw Error('本周不可再次预支')
      prize(p, 0, 50, '钱庄')
      ex.debt = 50
      ex.borrowed = true
      return store()
    case 'play.repay':
      fee(ex.debt)
      ex.debt = 0
      return store()
    case 'play.open':
      ex.contest = !ex.contest
      return store()
    case 'play.defend':
      fee(10)
      ex.safe = true
      ex.contest = false
      return store()
    case 'play.raid':
      ex.raided = true
      ex.loan = { i: other.restored[0] }
      return store()
    case 'play.block':
      x.blocked=x.blocked.filter(n=>n!==d.to)
      if(d.on)x.blocked.push(d.to)
      return {message:d.on?'已屏蔽该同窗':'已解除屏蔽'}
    case 'play.daily':
      if(ex.daily)throw Error('今天已签到')
      ex.daily = true
      x.dust += 3
      prize(p, 0, 10, '签到')
      return store()
    case 'play.mission':
      if(ex.mission||ex.today<2)throw Error('请检查领取条件')
      ex.mission = true
      x.tickets++
      prize(p, 0, 20, '日课')
      return store()
    case 'play.season':
      if(!Season.steps.includes(d.i)||ex.season<d.i||ex.claims.includes(d.i))throw Error('未达目标或已领取')
      ex.claims.push(d.i)
      x.tickets += 2
      ex.materials += 3
      return store()
    case 'play.hero':
      ;(x.outfits5 ??= {})[ex.hero]={look:x.look, studio:x.studio, layered:ex.layered, outfit:ex.look}
      ex.hero = d.i
      const style=x.outfits5[ex.hero]
      x.look=x.citizens[0].look=style?.look||[0,0,0,0]
      x.studio=style?.studio
      ex.layered=style?.layered??(ex.hero===1)
      ex.look=style?.outfit??1
      return store()
    case 'play.look':
      delete ex.styles[ex.hero]
      if(d.i===4 && ex.heroes[ex.hero]<4)throw Error('当前角色达到四星后可穿戴专属礼服')
      ex.layered = false
      ex.look = d.i
      return store()
    case 'play.keep':
      x.keep = !x.keep
      return store()
    case 'play.shop':
      if ((ex.buy[k] || 0) >= (k === '传音符' ? 1 : 5)) throw Error('已达限购')
      fee(S.goods[k])
      ex.buy[k] = (ex.buy[k] || 0) + 1
      ex.bag[k] = (ex.bag[k] || 0) + 1
      return store()
    case 'play.send':
      if (!ex.bag[k]) throw Error('请先购买')
      ex.bag[k]--
      other.favor += k === '鲜花' ? 2 : -1
      return store()
    case 'play.broadcast':
      if (!ex.bag.传音符 || !d.text) throw Error('需要传音符和消息')
      ex.bag.传音符--
      x.news.unshift(p.name + ' · ' + d.text)
      return store()
    case 'play.like':
      other.likes[d.i]++
      return store()
    case 'play.list':
      if (!(d.price > 0 && k)) throw Error('请检查物品和价格')
      if(k.startsWith('SSR')||x.gear.includes(k)||k===ex.pet||k===ex.showPet||(!x.bag.includes(k)&&(!Object.hasOwn(S.goods,k)||!ex.bag[k])))throw Error('不可挂牌')
      if (x.bag.includes(k)) x.bag.splice(x.bag.indexOf(k), 1)
      else ex.bag[k]--
      x.exchange.push({ id: ++nextId, n: 1, item: k, price: d.price })
      return store()
    case 'play.trade': {
      let z = x.exchange.find((v) => v.id === d.id)
      if(!z)throw Error('已下架')
      if (z.n !== 1){fee(z.price);x.deals.unshift({item:z.item,kind:'示例交易',at:Date.now(),price:z.price,fee:Math.floor(z.price*(z.fee??3)/100)})}
      if (z.item.includes('·')) x.bag.push(z.item)
      else ex.bag[z.item] = (ex.bag[z.item] || 0) + 1
      x.exchange = x.exchange.filter((v) => v !== z)
      return store()
    }
    case 'play.seat':
      fee(d.price - x.seat)
      x.seat = d.price
      return store()
    case 'play.maintenance':
      fee(p.estate.level * 3 + p.estate.restored.length * 2)
      ex.maintain = true
      return store()
    case 'play.propose':
      x.bill = d
      return store()
    case 'play.ballot':
      x.bill = null
      return { message: '体验表决已完成' }
    case 'post':
      if (!d.text) throw Error('请填写内容')
      if (d.id) x.suggestions.find((z) => z.id === d.id).replies.push({ name: p.name, text: d.text })
      else x.suggestions.unshift({ id: ++nextId, name: p.name, text: d.text, likes: [], replies: [] })
      return store()
    case 'v4.ten': {
      const total=d.pool==='hero'?200:100
      if(x.tickets<total/10||p.side[0].cash<S.tax(x.spent,total,x.levy))throw Error('学习券或税金不足')
      let result = []
      for (let i = 0; i < 10; i++) result.push((await api('v4.draw', d)).result)
      return { result }
    }
  }
  switch (a) {
    case 'v4.me':
      x.bonus = S.gearBonus(x.gear, x.buffs, Date.now())
      ex.stats = S.stats(p, x, ex, Date.now())
      Object.assign(x.citizens[0], {
        ...Object.assign({},...Voyage.modules.map(m=>m.profile?.(ex,p,x))),decor: ex.decor,
        gear: x.gear,
        skin: x.skin,
        layered: ex.layered,
        power: ex.stats.power,
        avatar: ex.avatar,
        hero: ex.hero,
        outfit: ex.look,
        petName: ex.pet, petDye: ex.dye, studio: x.studio,
      })
      x.now = Date.now()
      x.coins = p.side[0].cash
      return { result: structuredClone(x) }
    case 'v4.lots':
      return { result: structuredClone(x.lots) }
    case 'v4.draw': {
      const spent = d.pool === 'hero' ? 20 : 10,
        tax = S.tax(x.spent, spent, x.levy)
      if(x.tickets<spent/10)throw Error('学习券不足')
      if (tax) fee(tax)
      x.spent += spent
      const roll = S.resolveGrade(
        x.bonus.rate,
        Math.floor(Math.random() * 1000000),

        x.low,
        x.personal,
      )

      x.low = roll.low
      const grade = roll.grade,
        pick = (v) => v[Math.floor(Math.random() * v.length)]
      x.tickets -= spent / 10
      const extra = Math.random() < 0.2 ? pick(Object.keys(cards).slice(0, 6)) : null
      if (extra) x.cards[extra] = (x.cards[extra] || 0) + 1
      let reward
      if (d.pool === 'hero') {
        const hero = pick([0, 1, 2, 3]),
          gain = S.tier[grade].stars,
          had = ex.heroes[hero] != null
        ex.heroes[hero] ??= 0
        ex.materials += gain
        reward = { item: grade + '·' + S.names[hero] + '·角色', hero, gain, had }
      } else {
        const slot =
          x.buffs.lens > Date.now() && x.target && Math.random() < 0.5
            ? x.target
            : pick(['冠', '衣', '履', '佩'])
        const item = [grade, pick(['星', '匠', '商']), slot].join('·')
        const dup = x.bag.includes(item),
          sealed = dup && x.buffs.box > Date.now() && !x.sealed
        const converted = dup && !sealed && (!x.keep || grade === 'SSR')
        const dust = converted ? S.refund(grade, x.bonus.dust) : 0
        if (sealed) {
          x.sealed = item
          x.buffs.box = 0
        } else if (!converted) x.bag.push(item)
        x.dust += dust
        reward = { item, converted, dust, sealed }
      }
      const result = { ...reward, extra, tax, at: Date.now() }
      x.draws.unshift(result)
      return { result }
    }
    case 'v4.craft':
      if(x.dust<cards[c][1])throw Error('星尘不足')
      x.dust -= cards[c][1]
      x.cards[c] = (x.cards[c] || 0) + 1
      break
    case 'v4.use':
      if(!x.cards[c])throw Error('技能卡不足')
      if (c === 'lens') x.target = d.slot
      x.buffs[c] = Date.now() + 86400000
      x.cards[c]--
      break
    case 'v4.equip':
      x.gear = d.gear
      x.skills = d.skills
      break
    case 'look':
      delete ex.styles[ex.hero]
      ex.layered = true
      x.studio = d.studio
      x.look = x.citizens[0].look = d.look
      break
    case 'skin':
      delete ex.styles[ex.hero]
      ex.layered = true
      x.studio = null
      x.skin = x.citizens[0].skin = d.items
      break
    case 'signature':
      x.citizens[0].signature = d.text
      break
    case 'recommend':
      x.suggestions[0].likes.push(1)
      break
    case 'ascend':
      x.goods['兑换碎片']--
      x.ascend++
      break
    case 'weave':
      if(x.fiber<2)throw Error('桑麻不足')
      x.fiber -= 2
      x.cloth++
      break
    case 'recycle':
      if(!x.cloth)throw Error('缺少织锦')
      x.cloth--
      prize(p, 0, 12, '回收')
      x.income += 12
      break
    case 'sell':
      if(!x.cloth)throw Error('缺少织锦')
      if (!(d.price > 0)) throw Error('请输入价格')
      x.cloth--
      x.listings.push({ owner: 1, id: ++nextId, price: d.price })
      break
    case 'buy':
    case 'unsell':
      if (a === 'buy') {
        fee(listing.price)
        x.sales.push({ ...listing, buyer: 1 })
      } else x.cloth++
      x.listings = x.listings.filter((z) => z !== listing)
      break
    case 'confirm':
    case 'refund':
      if (a === 'confirm') x.cloth++
      else prize(p, 0, sale.price, '退款')
      x.sales = x.sales.filter((z) => z !== sale)
      break
    case 'v4.bid': {
      const l = x.lots.find((z) => z.id === d.lot)
      if(+l.owner===1)throw Error('不能竞拍自己的藏品')
      if (d.amount < l.min) throw Error('出价低于底价')
      const reserve=Math.ceil(d.amount*x.levy*3/100)
      if(!(d.amount>l.myBid))throw Error('请提高委托价')
      fee(d.amount - l.myBid+reserve-(l.reserve||0))
      l.reserve=reserve
      if (!l.myBid) l.bidders++
      l.myBid = d.amount
      break
    }
    case 'stand':
      x.stand = x.citizens[0].stand = !x.stand
      break
    case 'v4.join':
    case 'v4.leave':
      x.member = !x.member
      x.count += x.member ? 1 : -1
      break
    case 'v4.vote':
      x.mail.unshift('示例表决 · ' + (d.yes ? '赞成' : '反对'))
      return { message: '模拟表决已记录' }
    case 'respond':
      if (d.yes) prize(p, 0, 10, '收礼')
      x.gifts = []
      break
    case 'zodiac':
      x.zodiac = d.i
      break
    case 'act':
      apply(p, d.op, d.v)
      break
    default:
      return { message: '联机功能仅供查看，预览版不会发送请求。' }
  }
  return { message: '已更新示例存档' }
}
