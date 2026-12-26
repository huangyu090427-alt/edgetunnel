// Shared, public gameplay definitions. Never store a server counter here.
globalThis.ShuRules = (() => {
  const names = ['沈砚', '沈知微', '埃文', '艾琳'],
    gifts = [
      '临卷 · 有效练习多得 2 通宝',
      '观星 · 有效练习多得 1 星尘',
      '织造 · 有效练习多得 1 桑麻',
      '寻宝 · 娱乐局暴击率提高 5%',
    ]
  const beasts = '鼠 牛 虎 兔 龙 蛇 马 羊 猴 鸡 狗 猪 青龙 朱雀 白泽 狮鹫 飞龙 独角兽'.split(' ')
  const goods = {
    鲜花: 5,
    鸡蛋: 3,
    草鞋: 3,
    传音符: 30,
    灵果: 6,
    云锦鞍: 45,
    青龙: 130,
    朱雀: 130,
    白泽: 150,
    狮鹫: 130,
    飞龙: 150,
    独角兽: 160,
  }
  // Values are indexed by grade name so adding a tier cannot silently relabel an existing reward.
  const tier = {
    D: { chance: 45, refund: 2, stars: 1, power: 8, set: 0 },
    C: { chance: 25, refund: 3, stars: 1, power: 12, set: 0 },
    B: { chance: 15, refund: 4, stars: 1, power: 16, set: 0 },
    A: { chance: 8, refund: 6, stars: 2, power: 32, set: 2 },
    'A+': { chance: 4, refund: 7, stars: 2, power: 40, set: 3 },
    S: { chance: 2, refund: 9, stars: 3, power: 48, set: 4 },
    SS: { chance: 0.8, refund: 14, stars: 4, power: 64, set: 5 },
    SSS: { chance: 0.17, refund: 25, stars: 5, power: 80, set: 6 },
    SSR: { chance: 0.03, refund: 100, stars: 12, power: 96, set: 7 },
  }
  const grades = Object.keys(tier),
    refunds = grades.map((k) => tier[k].refund)
  const furnaces = [
    { name: '青铜炉', cost: 8, chance: 80, win: 'A', fail: 'B' },
    { name: '秘银炉', cost: 16, chance: 40, win: 'S', fail: 'A' },
    { name: '天工炉', cost: 40, chance: 10, win: 'SS', fail: 'A+' },
  ]
  const legacyForge = { B: 3, A: 4, 'A+': 5, S: 6, SS: 7 }
  function featured(week, legacy=false) {
    const start = legacy ? Date.UTC(2024, 0, 1) : 0
    return ((Math.floor((Date.parse(week) - start) / 604800000) % 3) + 3) % 3
  }
  function forgeScore(week, i, hit, legacy=false) {
    const r = furnaces[i]
    const base = legacy ? legacyForge[hit ? r.win : r.fail] : (hit ? [8,16,40][i] : 1)
    return base + (featured(week,legacy) === i ? (legacy ? 1 : 2) : 0)
  }
  function refund(grade, multiplier, cost) {
    const base = Math.ceil((tier[grade].refund * multiplier) / 100)
    return cost == null ? base : Math.min(cost - 1, base)
  }
  const odds = (rate = 100) =>
    grades.map(
      (k) =>
        +(tier[k].chance + (k === 'SSR' ? 1 : k === 'D' ? -1 : 0) * (rate - 100) * 0.0003).toFixed(5),
    )
  // Input roll is drawn by the server, never accepted as an API parameter.
  function resolveGrade(rate, roll, low = 0, personal = true, guaranteed = false) {
    const weights = odds(rate)
    let grade = grades.find((g, i) => (roll -= Math.round(weights[i] * 10000)) < 0) || 'SSR'
    if (guaranteed) grade = 'SSR'
    if (personal && low >= 59 && grade !== 'SSR') grade = 'SSS'
    return {
      grade,
      low: !personal ? low : ['SSS', 'SSR'].includes(grade) ? 0 : low + 1,
    }
  }
  function gearBonus(gear, buffs, t) {
    const count = (f) => gear.filter((k) => k.split('·')[1] === f).length
    const on = (k) => buffs[k] > t
    const set = gear.length === 4 ? Math.min(...gear.map((k) => tier[k.split('·')[0]].set)) : 0
    return {
      set,
      rate: 100 + 50 * on('bless') + 20 * (count('星') >= 2) + 10 * (set >= tier.S.set),
      dust: 100 + 50 * on('forge') + 25 * (count('匠') >= 2) + 10 * (set >= tier.A.set),
      discount: Number(on('seal')) + Number(count('商') >= 2),
    }
  }
  function stats(p, q, x, t) {
    const star = x.heroes[x.hero] || 0,
      suit = gearBonus(q.gear, q.buffs || {}, t).set
    const overdue = Object.values(p.wrong).filter((w) => w.due < t - 7 * 86400000).length
    const knowledge = Math.min(500, Math.floor(Math.sqrt(80 * (p.side[0].xp + p.side[1].xp))))
    const equipment = q.gear.reduce((v, k) => v + tier[k.split('·')[0]].power, 0) + suit * 12
    const companion = Math.min(
      100,
      (x.pet ? 20 : 0) + x.bond * 4 + Math.min(20, p.estate.love[p.estate.pet] * 2),
    )
    const focus = 40 - Math.min(40, overdue * 4)
    return {
      knowledge,
      equipment,
      companion,
      focus,
      star,
      suit,
      crit: Math.min(25, 5 + star + 2 * suit + (x.hero === 3 ? 5 : 0)),
      power: 100 + knowledge + equipment + companion + focus + star * 18,
    }
  }
  function fresh() {
    return {
      hero: 1,
      heroes: { 1: 0 },
      look: 1,
      skins: [1],
      bag: {},
      pet: '兔',
      bond: 0,
      favor: 0,
      likes: [0, 0, 0],
      rating: 1000,
      wins: 0,
      best: 0,
      season: 0,
      paid: 0,
      materials: 0,
    }
  }
  function tax(spent, amount, rate = 4) {
    const due = (v) =>
      Math.floor(((Math.max(0, v - 50) + Math.max(0, v - 300) + Math.max(0, v - 1000)) * rate) / 100)
    return due(spent + amount) - due(spent)
  }
  return {
    resolveGrade,
    tier,
    refund,
    gearBonus,
    featured,
    legacyForge,
    forgeScore,
    refunds,
    furnaces,
    odds,
    names,
    gifts,
    beasts,
    goods,
    grades,
    stats,
    fresh,
    tax,
  }
})()
