// Each atlas uses fixed poses. Composite overlays are portable, inventory never follows a preview.
globalThis.Tailor = (() => {
  const V = Voyage,
    S = ShuRules
  S.names.push('陆明珠', '顾衡', '诺拉', '莱昂')
  S.gifts.push(
    '行商 · 有效练习得 1 通宝，首轮加鲜花',
    '精工 · 首两轮得 2 桑麻',
    '星仪 · 首两轮得 2 星尘',
    '探航 · 首轮得灵果，第三轮得 3 通宝',
  )
  V.tracks.push('千里互市', '天工遗卷', '长夜星图', '海上罗盘')
  V.paths.push(
    ...[
      '识货1通宝1 盐引2桑麻1 蕃坊1鲜花1 结伴3灵果1 关津3通宝3 大市4星尘2',
      '起墨1桑麻1 榫卯1星尘1 引锤2通宝2 鎏金3星尘1 窑变3桑麻2 百工4灵果1',
      '星盘1星尘1 月晷2鲜花1 观象2通宝2 经度3星尘2 银河4桑麻2 归零4通宝3',
      '起锚1桑麻1 洋流2灵果1 寻岛2星尘1 海图3鲜花1 沿岸4通宝3 返港4星尘2',
    ].map((line) =>
      line.split(' ').map((s) => {
        const [, name, r, key, v] = s.match(/^(\D+)(\d)(\D+)(\d+)$/)
        return { name, r: +r, key, v: +v }
      }),
    ),
  )
  const stories = [
    '把朝廷账册摊在山河图上的年轻学士。',
    '她在宫墙之上观星，把每个新发现藏入袖中。',
    '誓守王城的骑士，遇到难题总爱先画出阵形。',
    '她带着蔷薇信笺，在舞会和码头之间往来。',
    '丝路商旅 · 祖母留下的一杆秤，教会她将信誉看得比珠玉更重。',
    '营造匠人 · 为了重建河上木桥，他沿着旧图纸走遍两城。',
    '天文学者 · 从母亲的航海日记中，她发现了一颗没有名字的星。',
    '远洋领航员 · 他从遇险的船队里带回了罗盘和一张残缺的海图。',
  ]
  const types = ['典礼', '日常', '行动'],
    sources = ['四星命轨', '角色入队', '一星命轨'],
    need = [4, 0, 1]
  const heroArt = [
    '/role0.webp',
    '/role1.webp',
    '/role2.webp',
    '/role3.webp',
    '/role4.webp',
    '/role5.webp',
    '/role6.webp',
    '/role7.webp',
  ]
  const req = [
    ['驼铃初响', 2],
    ['修桥图记', 4],
    ['第一颗星', 6],
    ['西风起航', 8],
  ]
  function init(x) {
    x.styles ??= {}
    x.wardrobes ??= {}
    x.journeyRounds ??= 0
  }
  function profile(x) {
    return {
      customCut: !!x.styles?.[x.hero],
      cut: x.styles?.[x.hero] || (x.hero >= 4 ? [1, -1, -1, -1] : null),
    }
  }
  function study({ x, give }) {
    x.journeyRounds = (x.journeyRounds || 0) + 1
    const bonus = Number(x.heroes[x.hero] >= 3)
    if (x.hero === 4) {
      give('通宝', 1 + bonus)
      if (x.today === 1) give('鲜花', 1)
    }
    if (x.hero === 5 && x.today <= 2) give('桑麻', 2 + bonus)
    if (x.hero === 6 && x.today <= 2) give('星尘', 2 + bonus)
    if (x.hero === 7) {
      if (x.today === 1) give('灵果', 1)
      if (x.today === 3) give('通宝', 3 + bonus)
    }
  }
  const allowed = (x, h, c) => Number.isInteger(c) && c >= 0 && c < 3 && x.heroes[h] >= need[c]
  // Slot IDs 1 / 2 in this capsule are independent of unlock IDs for the historic 4-slot looks.
  const isMix = (hero, cut) => hero === 1 && cut?.length === 7 && cut[0] === 1
  const capsule = [
    { slot: '上衣', names: ['玉兰纱袖', '玄羽护腕'] },
    { slot: '下装', names: ['流萤百褶', '飞凤长裳'] },
    { slot: '鞋履', names: ['杏花锦履', '铜扣马靴'] },
  ]
  const capsuleArt = ['/zw-portrait.webp', '/zw-skirts.webp', '/zw-tops.webp']
  const defaults = h => h === 1 ? [1,-1,-1,-1,1,1,1] : [1,-1,-1,-1]
  function validSet(x, h, set) {
    return Array.isArray(set) && (set.length === 4 || isMix(h, set)) &&
      Array.from(set).every((k,i) => i < 4 ? ((i > 0 && k === -1) || allowed(x,h,k)) : (k === 1 || k === 2))
  }
  function caption(v) {
    const h = v.characterId ?? v.hero
    if (isMix(h,v.cut)) return ['玉兰', '玄羽'][v.cut[4]-1] + ' · ' + ['流萤', '飞凤'][v.cut[5]-1]
    return types[v.cut?.[0]] || '典藏'
  }
  // All atlas crops refer to isolated, alpha-masked items, never to areas of a finished outfit.
  // Coordinates use a 1200 × 1800 stage. Origins align the neck, sash and heels on x=600.
  const layers = {
    hair: [0,0,900,1024,196,8,562.5,640],
    boots: [[960,0,410,430,451,1497,298,286],[960,435,410,589,451,1360,298,423]],
    skirts: [[0,0,768,1024,207,730,768,938],[768,0,768,1024,226,730,768,938]],
    tops: [[0,0,768,1024,193,212,768,1024],[768,0,768,1024,232,212,768,1024]],
  }
  async function drawCapsule(c,m,image) {
    const [portrait,skirts,tops] = await Promise.all(capsuleArt.map(image))
    const [, , , , upper,lower,boot] = m.cut
    c.save()
    c.scale(2/3, 2/3)
    c.drawImage(portrait,...layers.hair)
    c.drawImage(portrait,...layers.boots[boot-1])
    c.drawImage(skirts,...layers.skirts[lower-1])
    c.drawImage(tops,...layers.tops[upper-1])
    c.restore()
  }
  function run({ a, d, x, require }) {
    let h = d.hero
    require(Number.isInteger(h) && h >= 0 && h < 8)
    if (a === 'meet') {
      require(h >= 4 && x.heroes[h] == null && x.journeyRounds >= req[h - 4][1], '任务未完成或已入队')
      x.heroes[h] = 0
      return S.names[h] + ' 加入队伍 · 日常装已解锁'
    }
    require(h === x.hero, '请先切换出战角色')
    if (a === 'unstyle') {
      delete x.styles[h]
      return '已还原角色外观，装备属性不变'
    }
    const { set, slot } = d
    require(validSet(x, h, set), '试穿中有未解锁或不兼容的部件')
    require(Number.isInteger(slot) && slot >= 0 && slot < 3)
    ;(x.wardrobes[h] ??= {})[slot] = [...set]
    x.styles[h] = [...set]
    return S.names[h] + ' · 已穿戴并保存至方案 ' + (slot + 1)
  }
  const tints = ['#9e3640', '#267068', '#2c466b']
  function cloth(c, k, path) {
    const g = c.createLinearGradient(60, 0, 722, 0)
    ;[
      '#101e2e',
      tints[k],
      '#171828',
      tints[k],
      '#2d2630',
      tints[k],
      '#0c2335',
      tints[k],
      '#141626',
    ].forEach((v, i) => g.addColorStop(i / 8, v))
    c.fillStyle = g
    c.strokeStyle = '#ebc074'
    c.lineWidth = 4
    c.fill(new Path2D(path))
    c.stroke(new Path2D(path))
  }
  // Guild top: a split indigo brocade mantle, fastened to the action outfit.
  function merchantCape(c) {
    for (const side of [1, -1]) {
      c.save()
      if (side < 0) {
        c.translate(800, 0)
        c.scale(-1, 1)
      }
      const edge = new Path2D(
        'M417 216 C252 161 121 214 139 398 Q178 646 36 873 L116 859 L103 934 L214 870 L231 899 Q349 812 350 548Z',
      )
      const g = c.createLinearGradient(0, 0, 315, 95)
      for (const [stop, col] of [
        [0, '#301724'],
        [0.16, '#672b36'],
        [0.28, '#cf8340'],
        [0.31, '#253446'],
        [0.5, '#0d2836'],
        [0.62, '#2a6560'],
        [0.86, '#11353b'],
        [1, '#713a36'],
      ])
        g.addColorStop(stop, col)
      c.fillStyle = g
      c.fill(edge)
      c.clip(edge)
      c.strokeStyle = '#f7d78d'
      c.lineWidth = 12
      c.stroke(edge)
      c.strokeStyle = '#cb9349'
      c.lineWidth = 3
      for (let j = 0; j < 12; j++)
        for (let i = 0; i < 5; i++) {
          c.save()
          c.translate(i * 68 + 36 * (j % 2), 236 + j * 58)
          c.stroke(new Path2D('M-25 0 L0-29 L25 0 L0 29Z M-7 -6 H7 V6 H-7Z'))
          c.beginPath()
          c.arc(0, 0, 14, 0, Math.PI * 2)
          c.stroke()
          c.restore()
        }
      c.strokeStyle = '#ffe49e'
      c.lineWidth = 5
      c.stroke(new Path2D('M357 214 C190 188 157 258 175 381 Q207 650 93 847 L154 822 L132 902'))
      c.restore()
    }
  }
  async function draw(c, m, image, baseOnly = false) {
    const h = m.characterId,
      [cut, train, pin, pendant] = m.cut
    if (m.merchant) merchantCape(c)
    if (train >= 0) {
      const paths = [
        'M396 215 Q205 203 164 445 Q113 836 26 1104 Q254 1036 406 1098 Q621 1011 774 1104 Q658 788 639 435 Q572 209 396 215Z',
        'M408 252 Q20 179 77 505 T46 888 Q175 820 145 569 T413 291 M404 230 Q766 141 712 524 T757 812 Q641 780 655 543 T390 257',
        'M412 217 Q254 202 171 336 L94 736 L220 680 L281 732 L412 457 L603 643 L594 534 L746 681 L643 325 Q522 210 412 217',
      ]
      c.save()
      cloth(c, train, paths[train])
      c.clip(new Path2D(paths[train]))
      c.strokeStyle = '#e0ca8550'
      c.lineWidth = 3
      for (let i = -13; i <= 13; i++) {
        c.beginPath()
        c.moveTo(400, 180)
        c.quadraticCurveTo(395 + 26 * i, 500, 410 + 45 * i, 1140)
        c.stroke()
      }
      for (let i = 0; i < 17; i++)
        for (let j = 0; j < 24; j++) {
          c.save()
          c.translate(i * 53 + (j % 2) * 26, j * 54)
          c.scale(0.4, 0.4)
          c.stroke(new Path2D('M0 -26 Q4 -8 18 0 Q2 5 0 26 Q-4 8 -18 0Q-2 -8 0 -26Z'))
          c.restore()
        }
      c.restore()
    }
    if (isMix(h,m.cut)) {
      await drawCapsule(c,m,image)
      if (!baseOnly) jewels(c,m,0)
      return
    }
    const original = h === 1 && cut === 0,
      img = await image(original ? ShituA3.redSrc : heroArt[h])
    const col = h === 1 ? cut - 1 : cut,
      edges = original
        ? [0, 1]
        : h === 1
          ? [0, 0.49, 1]
          : h === 3
            ? [0, 0.37, 0.68, 1]
            : h === 2
              ? [0, 0.35, 0.68, 1]
              : [0, 1 / 3, 2 / 3, 1]
    const a = original ? 0 : h === 3 && col === 1 ? 0.392 : edges[col],
      b = original ? 1 : h === 3 && col === 0 ? 0.386 : edges[col + 1],
      w = (b - a) * img.width
    const sz = Math.min(1186 / img.height, 796 / w)
    c.drawImage(
      img,
      a * img.width,
      0,
      w,
      img.height,
      (800 - w * sz) / 2,
      1193 - img.height * sz,
      w * sz,
      img.height * sz,
    )
    if (!baseOnly) jewels(c, m, 0)
  }
  // All pivots are in the 800 × 1200 output space. Only the new ornaments move.
  function jewels(c, m, time) {
    const h = m.characterId,
      [cut, , pin, pendant] = m.cut
    const wind = Math.sin(time * 1.8) * 0.7 + Math.sin(time * 3.6) * 0.27
    if (pin >= 0) {
      const px = [348, 344, 356, 348, 348, 347, 332, 330][h]
      c.save()
      c.translate(isMix(h,m.cut) ? 316 : px, cut === 0 ? 81 : 98)
      // Two bead chains on the comb. Each link inherits the bend of its parent.
      for (let k = 0; k < 2; k++) {
        c.save()
        c.translate(-6 - k * 13, 0)
        for (let j = 0; j < 5 + k * 2; j++) {
          c.rotate(
            (j === 0 ? 0.12 + 0.035 * k : 0) + 0.032 * wind + 0.016 * Math.sin(time * 2.8 - j * 0.47),
          )
          c.lineWidth = 2
          c.strokeStyle = '#edca89'
          c.beginPath()
          c.moveTo(0, 0)
          c.lineTo(0, 13)
          c.stroke()
          c.translate(0, 13)
          c.fillStyle = j % 2 ? '#ffedc2' : ['#b61532', '#62d7bc', '#6d90d3'][pin]
          c.beginPath()
          c.arc(0, 0, j % 2 ? 3.1 : 4.2, 0, Math.PI * 2)
          c.fill()
          c.stroke()
        }
        c.restore()
      }
      c.rotate(-0.41 + 0.055 * wind)
      for (let k = 0; k < 5; k++) {
        c.rotate((2 * Math.PI) / 5)
        cloth(
          c,
          pin,
          ['M0 0Q-20-15 0-42 Q20-14 0 0', 'M0 0Q-20-19 0-24 Q20-19 0 0', 'M0 0L-7-15L0-34L6-15Z'][pin],
        )
      }
      c.fillStyle = '#ffe7a8'
      c.beginPath()
      c.arc(0, 0, 8, 0, 7)
      c.fill()
      c.restore()
    }
    if (pendant >= 0) {
      c.save()
      c.translate(
        isMix(h,m.cut) ? 458 : [465, 340, 352, 401, 449, 452, 430, 425][h],
        isMix(h,m.cut) ? 534 : [482, 443, 430, 405, 414, 450, 446, 414][h],
      )
      c.rotate(-0.119 * wind)
      c.strokeStyle = '#f5cf84'
      c.lineWidth = 3
      c.stroke(new Path2D('M0 0 Q18 46 1 74 M3 1 Q-5 57 1 74'))
      cloth(
        c,
        pendant,
        ['M0 52L22 80L0 114L-22 80Z', 'M0 61A19 19 0 1 0 1 61Z', 'M-17 59H17L14 103L0 115L-15 103Z'][
          pendant
        ],
      )
      for (let k = -3; k <= 3; k++) {
        c.save()
        c.translate(0, 99)
        c.rotate(k * 0.086 - 0.12 * Math.sin(2.3 * time + k * 0.16))
        c.strokeStyle = k % 2 ? '#fff1bb' : '#d39e56'
        c.stroke(new Path2D('M0 0 q4 16 0 ' + (46 - Math.abs(k) * 3)))
        c.restore()
      }
      c.restore()
    }
  }
  function animate(node, m, current = () => true) {
    if (!m.cut || (m.cut[2] < 0 && m.cut[3] < 0) || !node.closest('.asc7') || Journey.reduced()) return
    const c = node.getContext('2d')
    const base = document.createElement('canvas')
    base.width = node.width
    base.height = node.height
    const ctx = base.getContext('2d')
    ctx.scale(base.width/800,base.height/1200)
    ctx.imageSmoothingQuality='high'
    let prev = 0
    function tick(now) {
      if (!current() || !node.isConnected || node.closest('dialog:not([open])')) return
      if (now - prev > 50) {
        const paused = Journey.reduced()
        if (!document.hidden && (!node.closest('.hero40') || !document.querySelector('dialog[open]'))) {
          c.clearRect(0, 0, node.width, node.height)
          c.drawImage(base, 0, 0)
          c.save()
          c.scale(node.width/800,node.height/1200)
          jewels(c, m, paused ? 0 : now / 1000)
          c.restore()
          node.dataset.motion = paused ? 'off' : 'on'
        }
        if (paused) return
        prev = now
      }
      requestAnimationFrame(tick)
    }
    draw(ctx, m, ShituLook.image, true)
      .then(() => requestAnimationFrame(tick))
      .catch(() => {
        node.dataset.motion = 'off'
      })
  }
  const voice = [
    '我在账上少写了一斗谷，还是再算一遍吧。',
    '庭前那点光，是星，还是檐上的露水？',
    '战鼓响过三声，我便知道该向哪边列阵了。',
    '舞会散了，一起去看看码头的新船吗？',
    '风沙会抹平脚印，过秤的分量可忘不得。',
    '两岸传来的凿声，今天总算对上了。',
    '你看，日记里那颗无名星又升起来了。',
    '罗盘向北，故乡却在船尾。',
  ]
  let quote = '',
    lastHero = -1
  let h = -1,
    set,
    contrast = false,
    part = 0,
    style = -1,
    owned = false,
    slot = 0,
    origin = -1
  const groups = ['整装', '披帛', '发簪', '腰佩']
  function page({ m, self, btn, action, send, face, controls, low, cue }) {
    const x = m.ex
    if (h < 0 || lastHero !== x.hero) {
      lastHero = x.hero
      quote = ''
      h = x.hero
      set = self.cut?.slice() || [1, -1, -1, -1]
    }
    const reset = () => {
      h = x.hero
      set = self.cut?.slice() || [1, -1, -1, -1]
      contrast = false
    }
    const fresh = h !== x.hero,
      locked = x.heroes[h] == null,
      quest = req[h - 4],
      sets = x.wardrobes[h] || {}
    const valid = set.every((k, i) => (i && k === -1) || allowed(x, h, k)),
      v = { characterId: h, cut: set }
    const filter = types
      .map((s, i) => {
        if (
          (owned && !allowed(x, h, i)) ||
          (style !== -1 && style !== i) ||
          (origin >= 0 && origin !== i)
        )
          return ''
        return btn(
          s + ' · ' + groups[part] + (allowed(x, h, i) ? ' ✓' : ' 〔' + sources[i] + '〕'),
          () => {
            set[part] = i
            cue(390 + 80 * i)
          },
        )
      })
      .join('')
    return (
      '<div class="closet7"><div class="mirror7 ' +
      (!low && x.heroes[h] >= 4 ? 'asc7' : '') +
      '">' +
      (contrast ? face(self) : '') +
      face(v) +
      '<span>' +
      S.names[h] +
      ' · ' +
      types[set[0]] +
      '</span></div><div class="tools7"><small>万 象 衣 橱　/　历史幻想</small><h2>' +
      S.names[h] +
      '</h2>' +
      S.names
        .map((s, i) =>
          btn(
            s,
            () => {
              quote = ''
              h = i
              set = x.styles[i]?.slice() || [1, -1, -1, -1]
            },
            i === h,
          ),
        )
        .join('') +
      '<p>' +
      stories[h] +
      '<br>' +
      S.gifts[h] +
      '</p>' +
      btn('轻叩衣镜', () => {
        quote = quote ? '' : voice[h]
        cue(461 + h * 38)
      }) +
      (quote ? '<p role="status">「' + quote + '」</p>' : '') +
      (locked
        ? quest
          ? btn(
              quest[0] + ' · 有效研习 ' + x.journeyRounds + '/' + quest[1],
              action('meet', { hero: h }),
              x.journeyRounds < quest[1],
            )
          : '万象阁 · 角色池招募'
        : fresh
          ? btn('切换出战', action('hero', { i: h }))
          : '当前出战') +
      '<hr>' +
      groups
        .map((k, i) =>
          btn(
            k,
            () => {
              part = i
            },
            part === i,
          ),
        )
        .join('') +
      btn(owned ? '只看已拥有' : '全部藏品', () => {
        owned = !owned
      }) +
      '<div>' +
      btn('风格 · ' + (types[style] || '所有'), () => {
        style = style === 2 ? -1 : style + 1
      }) +
      btn('来源 · ' + (sources[origin] || '所有'), () => {
        origin = origin === 2 ? -1 : origin + 1
      }) +
      '</div>' +
      '<div class="swatch7">' +
      (filter || '此筛选下暂无部件') +
      (part
        ? btn('卸下', () => {
            set[part] = -1
          })
        : '') +
      '</div>' +
      '<p>整装锁定袖口、下装、鞋履和手势。披帛在身后，长裙会遮挡。发簪与腰佩可跨款搭配。' +
      (valid ? '' : '含试穿件，需对应星级。') +
      '</p>' +
      btn('一键成套', () => {
        set = set.map(() => set[0])
      }) +
      btn('还原', reset) +
      btn(contrast ? '单人' : '对比', () => {
        contrast = !contrast
      }) +
      btn('透明 PNG', () => ShituLook.save(v)) +
      '<div>' +
      [0, 1, 2]
        .map((i) =>
          btn(
            '方案 ' + (i + 1) + (sets[i] ? ' ✦' : ''),
            () => {
              slot = i
              if (sets[i]) set = sets[i].slice()
            },
            i === slot,
          ),
        )
        .join('') +
      '</div>' +
      btn('保存并穿戴', action('style', { hero: h, set, slot }), !valid || fresh) +
      btn(
        '清除幻化',
        async () => {
          await send('play.unstyle', { hero: h })
          set = [1, -1, -1, -1]
        },
        fresh,
      ) +
      controls(btn) +
      '</div></div>'
    )
  }
  V.register({
    init,
    profile,
    actions: ['style', 'unstyle', 'meet'],
    study,
    run,
    tab: 22,
    title: '衣橱',
    page,
  })
  return { types, draw, allowed, stories, animate, isMix, caption, validSet, capsule }
})()
