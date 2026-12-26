globalThis.Manor = (() => {
  const names = '主宅 花园 农田 马厩 书房 工坊 商铺 仓库 博物馆 码头 石径 树林 亭台 水井 旌旗'.split(' ')
  const jobs = [
    '裁缝 桑线 锦缎 5',
    '炼金 朱砂 金箔 6',
    '驯兽 谷物 饲粮 5',
    '考古 陶泥 封泥 6',
    '建筑 松木 梁柱 5',
    '商人 香料 香囊 6',
  ].map((r) => r.split(' '))
  const template = [6, 3, 17, 21, 5, 1, 18, 9, 11, 24, 12, 15, 14, 23, 7]
  function init(x) {
    x.ap ??= 0
    if (!x.land)
      x.land = {
        rev: [0, 0],
        maps: [template, template.map((k) => 24 - k)].map((map) => map.map((k) => [k, 0])),
        stock: Array(12).fill(0),
        rank: 1,
        notes: [],
        count: 0,
        likes: 0,
      }
    const l = x.land
    if (l.day !== x.day) {
      l.day = x.day
      l.count = 0
      l.visited = []
      l.aid = false
    }
  }
  function profile(x) {
    return { grounds: x.land.maps, estateRank: x.land.rank, estateLikes: x.land.likes }
  }
  function study({ x }) {
    x.ap = Math.min(30, (x.ap || 0) + 3)
  }
  function valid(map) {
    return (
      Array.isArray(map) &&
      map.length === 15 &&
      new Set(map.map((e) => e?.[0])).size === 15 &&
      map.every(
        (v) =>
          Array.isArray(v) &&
          v.length === 2 &&
          Number.isInteger(v[0]) &&
          v[0] >= 0 &&
          v[0] < 25 &&
          [0, 1].includes(v[1]),
      )
    )
  }
  function run({ x, q, d, a, u, target, pay, require, text }) {
    const l = x.land,
      { map, city, i } = d
    if (a === 'layout') {
      require([0, 1].includes(city) && valid(map), '建筑位置重叠或超出边界')
      require(l.rev[city] === d.rev, '其他设备已修改，请重载布局')
      l.maps[city] = structuredClone(map)
      l.rev[city]++
      return '布局已保存'
    }
    if (a === 'garden') {
      require(target?.land && ['浇水', '点赞', '留言'].includes(d.op), '请选择同窗')
      const key = d.to + '-' + d.op
      require(!l.visited.includes(key), '今天已互动')
      const note = d.op === '留言' ? text(d.note, 40) : ''
      const dest = target.land
      if (d.op === '浇水') dest.stock[2] = Math.min(99, dest.stock[2] + 1)
      if (d.op === '点赞') dest.likes++
      dest.notes.unshift({ n: u?.n || 1, day: x.day, op: d.op, note })
      dest.notes = dest.notes.slice(0, 60)
      l.visited.push(key)
      return '已' + d.op
    }
    if (a === 'supplies') {
      require(!l.aid, '每日一次')
      const energy = Number(x.ap < 30),
        silk = Number(l.stock[0] < 99)
      require(energy || silk, '行动和桑线已满，补给保留')
      l.aid = true
      x.ap = Math.min(30, x.ap + 1)
      l.stock[0] = Math.min(99, l.stock[0] + 1)
      return '水井补给 · 桑线 +' + silk + '，行动 +' + energy
    }
    if (a === 'estateUp') {
      require(l.rank === 1 && l.stock[10] > 0, '需要梁柱 ×1')
      l.stock[10]--
      l.rank++
      return '主宅扩建成功 · 每日委托 +1'
    }
    require(Number.isInteger(i) && i >= 0 && i < 6)
    const [job, raw, good, v] = jobs[i],
      s = l.stock
    if (a === 'gather') {
      require(x.ap >= 1 && s[i] < 99, '行动不足或仓库已满')
      x.ap--
      s[i]++
      return job + ' · ' + raw + ' +1'
    }
    if (a === 'process') {
      require(s[i] > 0 && s[i + 6] < 99 && x.ap >= 1, '需要原料和 1 行动')
      x.ap--
      s[i]--
      s[i + 6]++
      return good + ' +1'
    }
    require(s[i + 6] > 0, '先加工成品')
    if (a === 'useGood') {
      const item = ['云锦碎片', '星尘', '灵果', '修复砂', '行动', '鲜花'][i]
      if (i === 1) q.dust++
      else if (i === 4) {
        require(x.ap < 30)
        x.ap++
      } else x.bag[item] = (x.bag[item] || 0) + 1
      s[i + 6]--
      if (x.bag.云锦碎片 >= 5) {
        x.bag.云锦碎片 -= 5
        x.bag.云锦鞍 = (x.bag.云锦鞍 || 0) + 1
        return '五片锦缎织成云锦鞍'
      }
      return item + ' +1'
    }
    require(l.count < 3 + l.rank, '今日委托已满')
    pay(+v, job + '委托')
    s[i + 6]--
    l.count++
    return '交付 ' + good + ' · 通宝 +' + v
  }
  let city = 0,
    guest = 0,
    staged,
    idx = 0,
    job = 0,
    history = [],
    owner,
    revision
  const reset = () => {
    staged = null
    history = []
    idx = 0
  }
  function page({ m, student, btn, action, set, val, esc, send }) {
    const x = m.ex,
      l = x.land,
      peer = m.citizens.find((c) => c.n === guest && c.grounds),
      home = !peer
    if (!staged || owner !== student) {
      owner = student
      staged = structuredClone(l.maps[city])
      revision = l.rev[city]
      history = []
    }
    const map = peer ? peer.grounds[city] : staged,
      rank = peer?.estateRank || l.rank,
      save = () => {
        history.push(structuredClone(staged))
        if (history.length > 40) history.shift()
      }
    function move(k) {
      const n = staged.findIndex((r) => r[0] === k)
      if (n >= 0) {
        idx = n
        job = [4, 0, 0, 2, 3, 1, 5, 5, 3, 5][idx] ?? job
        return
      }
      save()
      staged[idx][0] = k
    }
    const board = Array.from({ length: 25 }, (_, k) => {
      let i = map.findIndex((e) => e[0] === k),
        r = Math.floor(k / 5),
        c = k % 5,
        z = i === 0 && rank === 2 ? 15 : i
      return (
        '<div class="plot10 ' +
        (i === idx ? 'picked10' : '') +
        '" style="left:' +
        (45 + (c - r) * 10) +
        '%;top:' +
        (11 + (c + r) * 9.4) +
        '%;z-index:' +
        (10 + c + r) +
        '">' +
        (i < 0
          ? ''
          : '<span style="background-position:' +
            ((z % 4) * 100) / 3 +
            '% ' +
            (Math.floor(z / 4) * 100) / 3 +
            '%;transform:scaleX(' +
            (map[i][1] ? -1 : 1) +
            ')"></span>') +
        btn(i < 0 ? '空地 ' + (k + 1) : names[i], () => move(k), !home) +
        '</div>'
      )
    }).join('')
    const pick = jobs[job],
      s = l.stock
    const visit = peer
      ? '<h2>№' +
        peer.n +
        ' 的庄园</h2>' +
        ['浇水', '点赞'].map((op) => btn(op, action('garden', { op, to: peer.n }))).join('') +
        '<input id="guest10" placeholder="留言，最多 40 字" maxlength="40">' +
        btn('留言', () => send('play.garden', { op: '留言', to: peer.n, note: val('guest10') })) +
        btn('返回我的庄园', () => {
          guest = 0
        })
      : ''
    const shortcuts = [
      btn('扩建 · 梁柱 ×1', action('estateUp'), rank > 1 || !s[10]),
      btn('采集桑线', action('gather', { i: 0 }), !x.ap),
      btn('收取谷物', action('gather', { i: 2 }), !x.ap),
      btn('照料灵宠', set(23)),
      btn('前往研习', set(0)),
      btn('炼金工坊', set(20)),
      btn('商会', set(15)),
      '<h3>仓库 · 每格上限 99</h3>' +
        jobs
          .map(([name, raw, good], i) =>
            btn(
              name + '　' + raw + ' ×' + s[i] + ' / ' + good + ' ×' + s[i + 6],
              () => {
                job = i
              },
              i === job,
            ),
          )
          .join(''),
      btn('进入博物馆', set(24)),
      btn('委托拍卖', set(6)),
    ]
    return (
      '<div class="land10"><div><div class="tools10">' +
      ['东方府邸', '西方庄园']
        .map((k, i) =>
          btn(
            k,
            () => {
              city = i
              reset()
            },
            city === i || history.length > 0,
          ),
        )
        .join('') +
      '　主宅 ' +
      rank +
      ' 级 · ' +
      (peer?.estateLikes ?? l.likes) +
      ' 赞</div><div class="frame10"><div class="iso10 city10' +
      city +
      '">' +
      board +
      '</div></div>' +
      (home
        ? '<p>选建筑，再点空地移动。占用格不可重叠。朝向可左右翻转。两城共用资产。</p>' +
          btn('旋转', () => {
            save()
            staged[idx][1] ^= 1
          }) +
          btn(
            '撤销',
            () => {
              staged = history.pop()
            },
            !history.length,
          ) +
          btn('重载', reset) +
          btn(
            '确认保存',
            async () => {
              await send('play.layout', { city, map: staged, rev: revision })
              reset()
            },
            !history.length,
          )
        : '') +
      '</div><div class="caption9">' +
      (visit ||
        '<small>已选 · ' +
          names[idx] +
          '　行动 ' +
          x.ap +
          '/30　每日委托 ' +
          l.count +
          '/' +
          (3 + l.rank) +
          '</small><div>' +
          (shortcuts[idx] || '庭园陈设') +
          btn('水井补给', action('supplies'), l.aid) +
          '</div><p>每天前四轮有效研习各 +3 行动。每日可免费领桑线与行动，完成一次裁缝订单。</p>' +
          jobs
            .map((j, i) =>
              btn(
                j[0],
                () => {
                  job = i
                },
                job === i,
              ),
            )
            .join('') +
          '<h3>' +
          pick[1] +
          ' ×' +
          s[job] +
          '　→　' +
          pick[2] +
          ' ×' +
          s[job + 6] +
          '</h3>' +
          btn('采集 · 1 行动', action('gather', { i: job }), !x.ap) +
          btn('加工 · 1 行动', action('process', { i: job }), !s[job] || !x.ap) +
          btn(
            '交付 · +' + pick[3] + ' 通宝',
            action('deliver', { i: job }),
            !s[job + 6] || l.count >= 3 + l.rank,
          ) +
          btn(
            '自用 · ' + ['云锦碎片 1/5', '星尘', '灵果', '修复砂', '行动', '鲜花'][job],
            action('useGood', { i: job }),
            !s[job + 6],
          ) +
          '<hr>拜访同窗 · 每人每日各一次<p>' +
          m.citizens
            .filter((c) => c.n !== student && c.grounds)
            .map((c) =>
              btn(
                '№' + c.n + ' ' + c.name,
                () => {
                  guest = c.n
                },
                history.length > 0,
              ),
            )
            .join('') +
          '</p><details><summary>访客簿 · ' +
          l.notes.length +
          '</summary>' +
          l.notes
            .map((r) => '<p>№' + r.n + ' · ' + esc(r.day) + ' ' + r.op + ' ' + esc(r.note) + '</p>')
            .join('') +
          '</details>') +
      '</div></div>'
    )
  }
  Voyage.register({
    tab: 25,
    title: '庄园',
    page,
    init,
    study,
    profile,
    actions: ['layout', 'garden', 'estateUp', 'supplies', 'gather', 'process', 'deliver', 'useGood'],
    run,
  })
  return { jobs, names, valid }
})()
