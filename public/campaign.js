// Standalone and server run these same transitions. Command payloads carry intent only.
globalThis.Voyage = (() => {
  const S = ShuRules,
    require = (test, why = '操作无效') => {
      if (!test) throw Error(why)
    }
  const tracks = ['山河策', '凤鸣九霄', '狮心誓约', '蔷薇王冠']
  // node, qualifying round of the day, grant, amount; daily cap is one grant per node.
  const paths = [
    '破卷1通宝2 开仓2通宝3 籍田3桑麻2 点金2星尘1 筹边4通宝4 江山图志4灵果1',
    '拾辉1星尘1 观器2桑麻1 琢玉2星尘1 卷藏3灵果1 寻珍4通宝3 丹凤归天4星尘2',
    '巡营1桑麻1 战鼓1灵果1 锻钢2桑麻2 旌旗3星尘1 归骑3通宝3 加冕4桑麻3',
    '初遇1鲜花1 市集2通宝2 花园2灵果1 远帆3桑麻1 盟书3通宝3 盛典4鲜花2',
  ].map((line) =>
    line.split(' ').map((tok) => {
      const [, name, r, key, v] = tok.match(/^(\D+)(\d)(\D+)(\d+)$/)
      return { name, r: +r, key, v: +v }
    }),
  )
  const ids =
    'rat ox tiger rabbit dragon snake horse sheep monkey rooster dog boar azure phoenix baize griffin drake unicorn'.split(
      ' ',
    )
  const petId = (k) => ids[S.beasts.indexOf(k)]
  function init(x) {
    if (!x.petBook) {
      x.legacyPet = { active: x.pet, bond: x.bond || 0, dye: !!x.dye }
      x.petBook = Object.fromEntries(
        ids.map((id) => [id, { bond: id === petId(x.pet) ? x.bond || 0 : 0, dye: !!x.dye }]),
      )
    }
    return x.petBook[petId(x.pet)]
  }
  function study(x, q, u, pay) {
    function give(key, v) {
      if (key === '通宝') pay(v, '命轨 · ' + tracks[x.hero])
      else if (key === '桑麻') u.fiber = (u.fiber || 0) + v
      else if (key === '星尘') q.dust += v
      else x.bag[key] = (x.bag[key] || 0) + v
    }
    for (const mod of modules) mod.study?.({ x, q, u, pay, give })
    x.lastPath = []
    for (const { name, r, key, v } of paths[x.hero].slice(0, x.heroes[x.hero])) {
      if (r === x.today) {
        give(key, v)
        x.lastPath.push(name + ' · ' + key + ' +' + v)
      }
    }
  }
  function act(a, d, x, q, p, t, pay) {
    let pet = init(x)
    if (a === 'star') {
      require(d.hero == null || d.hero === x.hero, '出战角色已变化')
      const before = x.heroes[x.hero]
      require(d.level == null || d.level === before, '星图已更新，请刷新')
      require(before < 6 && x.materials >= before + 2, '星印不足或已满星')
      x.materials -= before + 2
      x.heroes[x.hero]++
      return paths[x.hero][before].name + ' 已点亮 · 战力 +18'
    }
    if (a === 'pet') {
      const i = S.beasts.indexOf(d.item)
      require(i >= 0 && (i < 12 ? p.estate.days > i || i === 3 : x.bag[d.item] > 0), '尚未解锁')
      x.pet = d.item
      pet = init(x)
    } else if (['feed', 'dye'].includes(a)) {
      require(d.pet == null || d.pet === x.pet, '随行宠已变化')
      const feed = a === 'feed',
        item = feed ? '灵果' : '云锦鞍'
      require(x.bag[item] > 0, '缺少' + item)
      require(feed ? pet.bond < 25 : !pet.dye, feed ? '亲密已满' : '已着云锦')
      require(d.bond == null || d.bond === pet.bond, '亲密度已变化')
      const old = S.stats(p, q, x, t).power
      x.bag[item]--
      if (feed) pet.bond++
      else pet.dye = true
      x.bond = pet.bond
      x.dye = pet.dye
      return (
        x.pet +
        (feed
          ? ' · 亲密 ' +
            (pet.bond - 1) +
            ' → ' +
            pet.bond +
            ' · 战力 +' +
            (S.stats(p, q, x, t).power - old)
          : ' · 已着云锦')
      )
    } else throw Error('未知操作')
    x.bond = pet.bond
    x.dye = pet.dye
    return x.pet + ' · 随行中'
  }
  const commands = ['star', 'pet', 'feed', 'dye']
  const modules = []
  function setup(x, p, q) {
    init(x)
    for (const mod of modules) mod.init?.(x, p, q)
  }
  function apply(a, d, x, q, p, t, pay, ctx = {}) {
    setup(x, p, q)
    const mod = modules.find((m) => m.actions?.includes(a))
    return mod ? mod.run({ a, d, x, q, p, t, pay, require, ...ctx }) : act(a, d, x, q, p, t, pay)
  }
  return {
    commands,
    act,
    study,
    init,
    petId,
    ids,
    tracks,
    paths,
    modules,
    setup,
    apply,
    register(m) {
      modules.push(m)
      commands.push(...(m.actions || []))
    },
  }
})()
