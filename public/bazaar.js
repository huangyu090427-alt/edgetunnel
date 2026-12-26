globalThis.Bazaar = (() => {
  const rate = (m) => m.marketFee ?? m.fee
  const time = (v) => String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0')
  const windowText = (m) => {
    const start = m.hours?.minute ?? 1320
    return '周三 ' + time(start) + ' 至 ' + time(start + 30)
  }
  function origin(k) {
    if (k === '织锦') return '织造局 · 2 份桑麻'
    if (k.startsWith('SSR·')) return '万象阁 / 拍卖'
    if (k.includes('·'))
      return '万象阁 / 拍卖 / 交易行' + (/^(A\+?|B|S|SS)·/.test(k) ? ' / 炼金或碎片' : '')
    return '商会 / 交易行'
  }
  function average(m, key) {
    const a = (m.deals || []).filter((r) => r.item === key)
    return a.length
      ? '近期 ' + a.length + ' 笔均价 ' + (a.reduce((v, r) => v + r.price, 0) / a.length).toFixed(1)
      : '暂无同物成交'
  }
  function review(m, student, a, d) {
    let item = d.item || '织锦',
      price = d.price,
      fee = rate(m),
      label = '',
      desc = ''
    if (a === 'play.trade' || a === 'buy') {
      const row = (a === 'play.trade' ? m.exchange : m.listings).find((r) => r.id === d.id)
      if (!row || row.n === student) return
      label = '确认买入'
      item = row.item || '织锦'
      price = row.price
      fee = row.fee ?? fee
      desc = a === 'buy' ? '织锦进入托管，十分钟后自动确认。' : '物品立即到账，成交后不可撤回。'
    } else if (a === 'play.list' || a === 'sell' || a === 'consign') {
      label = a === 'consign' ? '确认拍卖寄售' : '确认挂牌'
      if (a === 'consign') fee = Math.max(2, m.fee - m.bonus.discount)
      if (a === 'sell') fee = m.fee
      desc = '物品从背包转入托管。按实际成交价收手续费，经营所得税另计。'
    } else if (a === 'v4.bid') {
      const row = m.lots.find((r) => r.id === d.lot)
      if (!row) return
      label = '确认最高委托'
      price = d.amount
      item = row.item
      fee = row.fee
      desc =
        '冻结总额上限 ' +
        (price + Math.ceil((price * m.levy * 3) / 100)) +
        ' 通宝（含预留税）。已有冻结只补差额，结算退回余额。'
    } else if (a === 'play.seat') {
      label = '确认展示位出价'
      item = '展示位'
      fee = 0
      desc = '仅用于靠前展示，前六名按出价付费，其余退回。所有人均可免费参加竞拍。'
    } else if (a === 'play.shop') {
      label = '确认购买'
      price = ShuRules.goods[item]
      fee = 0
      desc = '今日限购 ' + (item === '传音符' ? 1 : 5) + ' 件。'
    } else return
    if (!Number.isSafeInteger(price) || price < 1 || price > 1000000) throw Error('请输入正整数价格')
    return new Promise((resolve) => {
      const dialog = document.createElement('dialog')
      dialog.className = 'offerB'
      dialog.innerHTML =
        '<small>双 城 商 会　／　虚拟通宝</small><h2></h2><strong></strong><p></p><footer><button autofocus>取消</button><button>确认交易</button></footer>'
      dialog.querySelector('h2').textContent = label + ' · ' + item
      dialog.querySelector('strong').textContent =
        price + ' 通宝' + (fee ? '　卖方手续费 ' + fee + '%' : '')
      dialog.querySelector('p').textContent =
        desc + (a === 'play.seat' ? '' : '\n来源　' + origin(item) + '\n' + average(m, item))
      dialog
        .querySelectorAll('button')
        .forEach((b, i) => (b.onclick = () => dialog.close(i ? 'ok' : '')))
      dialog.addEventListener(
        'close',
        () => {
          resolve(dialog.returnValue === 'ok')
          dialog.remove()
        },
        { once: true },
      )
      document.body.append(dialog)
      dialog.showModal()
    })
  }
  function page({ m, btn, set, tile, esc }) {
    const entries = m.deals || [],
      book = m.book || {},
      x = m.ex,
      stats = x.stats
    const moment = (t) => new Date(t + 28800000).toISOString().slice(5, 16).replace('T', ' ')
    return (
      '<div class="folioB"><div><small>双 城 公 示　/　' +
      esc(m.week) +
      ' 当周</small><h2>国库　' +
      m.treasury +
      ' 通宝</h2>' +
      [
        ['交易行', 15],
        ['拍卖', 6],
        ['国策', 16],
        ['议会', 7],
      ]
        .map(([s, i]) => btn(s, set(i)))
        .join('') +
      '</div><div class="gridB">' +
      tile(
        '本周账目 · 每次结算按净额归类',
        '新增 ' +
          (book.created || 0) +
          '　回收 ' +
          (book.burnt || 0) +
          '<br>入库 ' +
          (book.credit || 0) +
          '　出库 ' +
          (book.debit || 0) +
          '<br>玩家成交 ' +
          (book.sales || 0) +
          ' 笔，共 ' +
          (book.traded || 0) +
          ' 通宝<br>托管中 ' +
          (book.escrow || 0) +
          '<p>流通总量包含钱包、托管和国库。玩家互转不增发，系统拍品不计入玩家成交。</p>',
      ) +
      tile(
        '公职与议案记录',
        (m.minutes || [])
          .map(
            (e) => '<p>' + moment(e.t) + '　' + esc(e.what) + (e.amount ? '　' + e.amount : '') + '</p>',
          )
          .join('') || '本期暂无公开记录',
      ) +
      tile(
        '战力明细 · ' + stats.power,
        '基础 100　学识 ' +
          stats.knowledge +
          '　伙伴 ' +
          stats.companion +
          '　专注 ' +
          stats.focus +
          '　命轨 ' +
          stats.star * 18 +
          '<p>' +
          m.gear.map((k) => esc(k) + ' +' + ShuRules.tier[k.split('·')[0]].power).join('<br>') +
          '</p>四件同穿按最低品质取套装加成 +' +
          stats.suit * 12 +
          '。余额不计入战力，排位不使用战力。',
      ) +
      tile(
        '职业与材料',
        '每次有效研习补充 3 行动和 1 张勘察许可。庄园消耗行动生产，博物馆消耗许可勘察。每天最多 4 轮。<br>' +
          btn('去生产', set(25)) +
          btn('去勘察', set(24)) +
          btn('看命轨', set(21)),
      ) +
      '</div><h2>最近成交</h2><div class="gridB">' +
      [...new Set(entries.map((r) => r.item))]
        .map((k) =>
          tile(
            k,
            origin(k) +
              '<p>' +
              average(m, k) +
              '</p>' +
              entries
                .filter((v) => v.item === k)
                .slice(0, 8)
                .map(
                  (r) => moment(r.at) + '　' + esc(r.kind) + '　' + r.price + ' 通宝 · 手续费 ' + r.fee,
                )
                .join('<br>'),
          ),
        )
        .join('') +
      '</div>' +
      (entries.length ? '' : '首笔成交后显示，统计最近 100 笔中的同类商品。') +
      '</div>'
    )
  }
  Voyage.register({ tab: 26, title: '公示', page })
  return { review, average, origin, windowText }
})()
