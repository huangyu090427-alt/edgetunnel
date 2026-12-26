globalThis.Familiars = (() => {
  const S = ShuRules,
    V = Voyage,
    levels = ['幼年', '成长', '成年', '觉醒'],
    gate = [0, 3, 9, 18],
    love = [0, 1, 3, 6]
  const skills = [
    '机敏 寻粮 通宝 2 桑麻',
    '沉稳 垦田 桑麻 2 通宝',
    '勇猛 怒吼 护盾 1 灵果',
    '温柔 玉杵 灵果 1 星尘',
    '果断 行雨 桑麻 2 星尘',
    '冷静 察微 星尘 2 通宝',
    '热忱 飞驰 行动 1 桑麻',
    '和善 织云 桑麻 2 鲜花',
    '淘气 采摘 灵果 1 通宝',
    '守时 报晓 行动 1 星尘',
    '忠诚 守门 护盾 1 鲜花',
    '豁达 丰年 通宝 3 灵果',
    '坚毅 甘霖 行动 2 桑麻',
    '明朗 燃羽 星尘 3 鲜花',
    '博闻 鉴古 修复砂 2 星尘',
    '骁勇 翼卫 护盾 2 通宝',
    '孤傲 熔岩 桑麻 3 星尘',
    '纯真 引路 许可 1 灵果',
  ].map((s) => s.split(' '))
  const index = (x) => S.beasts.indexOf(x.pet),
    active = (x) => x.petBook[V.petId(x.pet)]
  function owns(x, p, k) {
    const i = S.beasts.indexOf(k)
    return i >= 0 && (i < 12 ? p.estate.days > i || i === 3 : x.bag[k] > 0)
  }
  function init(x, p) {
    x.day ??= '体验日'

    for (const a of Object.values(x.petBook)) {
      a.xp ??= 0
      a.stage ??= 0
    }
    if (x.showPet && !owns(x, p, x.showPet)) delete x.showPet
  }
  function study({ x, give }) {
    const a = active(x)
    a.xp = Math.min(60, a.xp + 1)
    if (x.today === 1 && a.stage >= 1) {
      const k = skills[index(x)][4]
      give(k, 1)
      x.passive = x.pet + ' · ' + k + ' +1'
    }
  }
  function run({ x, p, q, d, a, pay, require, u }) {
    const pet = active(x),
      i = index(x),
      j = pet.stage + 1,
      [, name, k, n] = skills[i]
    require(d.pet === x.pet && owns(x, p, x.pet), '请重新选择灵宠')
    if (a === 'exhibit') {
      x.showPet = d.follow ? null : x.pet
      return d.follow ? '展示跟随出战' : '已固定展示 · ' + x.pet
    }
    if (a === 'stroke') {
      require(x.strokeDay !== x.day, '今日已互动')
      x.strokeDay = x.day
      const gain = Number(pet.xp < 60)
      pet.xp += gain
      return x.pet + ' 蹭了蹭手心 · ' + (gain ? '经验 +1' : '经验已满')
    }
    if (a === 'evolve') {
      require(d.stage === pet.stage &&
        j <= 3 &&
        pet.xp >= gate[j] &&
        pet.bond >= love[j], '尚不满足进化条件')
      pet.stage = j
      return x.pet + ' 进化至' + levels[j]
    }
    require(pet.stage >= 1 && x.petDay !== x.day, '需成长阶段且今日未使用技能')
    const capacity = { 行动: 30 - (x.ap || 0), 许可: 20 - (x.permits || 0), 护盾: 3 - (x.shields || 0) }
    const v = Math.min(+n, capacity[k] ?? Infinity)
    require(v > 0, k + '已达上限，技能次数保留')
    if (k === '通宝') pay(v, '天赋 · ' + name)
    else if (k === '星尘') q.dust += v
    else if (k === '行动') x.ap = Math.min(30, (x.ap || 0) + v)
    else if (k === '许可') x.permits = Math.min(20, (x.permits || 0) + v)
    else if (k === '护盾') x.shields = Math.min(3, (x.shields || 0) + v)
    else if (k === '桑麻') {
      const owner = u || q
      owner.fiber = (owner.fiber || 0) + v
    } else x.bag[k] = (x.bag[k] || 0) + v
    x.petDay = x.day
    x.lastSkill = x.pet + ' · ' + name + ' · ' + k + ' +' + v
    return x.lastSkill
  }
  function profile(x) {
    const k = x.showPet || x.pet,
      a = x.petBook[V.petId(k)]
    return { showName: k, showDye: a.dye, showStage: a.stage }
  }
  const sprite = (name, stage, dye) => {
    const i = S.beasts.indexOf(name),
      r = stage === 3 ? 2 : stage
    return (
      '<span role="img" aria-label="' +
      name +
      '" class="spirit5 phase8 s8' +
      Math.floor(i / 6) +
      (dye ? ' silk5' : '') +
      '" style="background-position:' +
      (i % 6) * 20 +
      '% ' +
      r * 50 +
      '%"></span>'
    )
  }
  function page({ m, p, btn, set, action, pet5, controls, send }) {
    const x = m.ex,
      i = index(x),
      a = active(x),
      j = a.stage + 1,
      [mood, n, k, v, b] = skills[i]
    return (
      '<div class="creche8"><div class="vista8">' +
      pet5(x.pet, a.dye, a.stage) +
      '<h2>' +
      x.pet +
      '　·　' +
      levels[a.stage] +
      '</h2><p>' +
      mood +
      '　｜　经验 ' +
      a.xp +
      '　亲密 ' +
      a.bond +
      '/25</p>' +
      btn(
        '摸头',
        async () => {
          await send('play.stroke', { pet: x.pet })
          Journey.hit('feed')
        },
        x.strokeDay === x.day,
      ) +
      btn(
        '喂灵果 × ' + (x.bag.灵果 || 0),
        async () => {
          await send('play.feed', { pet: x.pet, bond: a.bond })
          Journey.hit('feed')
        },
        !x.bag.灵果 || a.bond >= 25,
      ) +
      btn(
        j > 3 ? '已觉醒' : '进化 · 经验 ' + gate[j] + ' / 亲密 ' + love[j],
        action('evolve', { pet: x.pet, stage: a.stage }),
        j > 3 || a.xp < gate[j] || a.bond < love[j],
      ) +
      '</div><div><small>契 约 灵 谱　/　出战 ' +
      x.pet +
      ' · 大厅 ' +
      (x.showPet || x.pet) +
      '</small><div class="steps8">' +
      levels.map((l, i) => '<div>' + pet5(x.pet, false, i) + l + '</div>').join('') +
      '</div><h2>' +
      n +
      '　·　' +
      k +
      ' +' +
      v +
      '</h2>成长后每日全队可发动一次。首轮有效研习被动得 ' +
      b +
      ' × 1。每轮经验 +1，每日首次摸头 +1。公平排位禁用。<p>行动上限 30，许可 20，娱乐护盾 3。</p>' +
      btn('发动 · ' + n, action('petSkill', { pet: x.pet }), !a.stage || x.petDay === x.day) +
      btn('固定在大厅', action('exhibit', { pet: x.pet })) +
      btn('展示跟随出战', action('exhibit', { pet: x.pet, follow: true })) +
      btn('选择出战和云锦', set(14)) +
      '<p>生肖按学习日解锁，兔初始赠送。神兽在商会或交易行获得。出战、固定展示的契约不可出售。等级与云锦跟随账号，售出只转移契约，再次获得时恢复。</p><p>家园伙伴单独培养。仅当前家园伙伴爱心计入战力，最多 20。含出战宠合计上限 100。</p>' +
      (x.lastSkill || '') +
      controls(btn) +
      '</div></div>' +
      '<div class="atlas8">' +
      S.beasts
        .map((k, i) => {
          const a = x.petBook[V.petId(k)]
          return (
            '<div>' +
            pet5(k, a.dye, a.stage) +
            btn(
              k +
                ' · ' +
                (owns(x, p, k) ? levels[a.stage] : i < 12 ? i + 1 + ' 日' : S.goods[k] + ' 通宝'),
              action('pet', { item: k }),
              !owns(x, p, k) || x.pet === k,
            ) +
            '<small>' +
            skills[i].slice(0, 2).join(' · ') +
            '</small></div>'
          )
        })
        .join('') +
      '</div>'
    )
  }
  V.register({
    tab: 23,
    title: '灵谱',
    page,
    init,
    study,
    profile,
    actions: ['stroke', 'evolve', 'exhibit', 'petSkill'],
    run,
  })
  return { skills, active, sprite, owns }
})()
