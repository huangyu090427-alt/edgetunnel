'use strict'
function enroll40() {
  formPanel(
    tag('史途 4.0　／　双城周议') +
      h('持帖入堂', 1) +
      sub('首次进入请填写老师提供的班级邀请码。老同学换设备可直接填写自己的登录码。') +
      '<label>班级邀请码<input type="password" id="invite40" maxlength="128"></label><label>个人登录码（换设备时填写）<input type="password" id="restore40" maxlength="68"></label><details><summary>换设备 · 学号和口令</summary><input id="number45" type="number" placeholder="学号"><input type="password" id="secret45" placeholder="个人口令"></details><p id="err40"></p>' +
      row(B('本机练习', 'arrival()') + B('连接班级', 'enter40()', 'primary')) +
      '<a href="/teacher-console.html">教师入口</a>',
  )
}
async function enter40() {
  const code = $('#restore40').value.trim() || autoCode()
  if (await autoLogin(code)) {
    if (!$('#number45').value) localStorage.setItem(AUTO_KEY, code)
    else window.byNumber45 = true
    arrival()
  } else $('#err40').textContent = loginIssue
}
const hall40 = (() => {
  const box = document.createElement('dialog')
  box.id = 'hall40'
  document.body.append(box)
  const cards = {
    bless: ['神佑一日', 30, 'SSR 基础概率相对 +50%'],
    lens: ['观星镜', 12, '目标部位概率 62.5%'],
    forge: ['熔金炉', 15, '重复分解 +50%'],
    echo: ['回响墨', 12, '首次到期订正得 12 尘'],
    seal: ['通商印', 10, '寄售费减 1 个百分点'],
    clock: ['沙漏', 8, '另一技能延长 6 小时'],
    brush: ['破阵笔', 8, '娱乐局保护一次连击，不改对错'],
    box: ['藏锋匣', 15, '封存一件重复装备，在万象阁换其他部位碎片'],
    bond: ['双生契', 12, '伙伴与上衣同系，完成有效练习得专属染料'],
    travel: ['逆旅券', 12, '下次修复可自动消耗一匹织锦抵 18 通宝'],
  }
  const tabs = [
    '周卷',
    '抽卡',
    '技能',
    '出装',
    '同窗',
    '市集',
    '拍卖',
    '议会',
    '信箱',
    '旧藏',
    '角色',
    '排位',
    '榜单',
    '谏言',
    '灵宠',
    '商会',
    '国策',
    '拜访',
    '账户',
    '钱庄',
    '炼金', '命轨', ...Voyage.modules.filter(m=>m.tab).sort((a,b)=>a.tab-b.tab).map(m=>m.title),
  ]
  let tab = 0,
    m,
    busy = false,
    notice = '',
    gear = [],
    skills = [],
    actions = []
  function btn(label, fn, disabled = false) {
    return (
      '<button ' +
      (disabled ? 'disabled' : '') +
      ' data-i="' +
      (actions.push(fn) - 1) +
      '">' +
      esc(label) +
      '</button>'
    )
  }
  function menu(id, items) {
    return (
      '<select id="' +
      id +
      '">' +
      items.map((v) => '<option value="' + esc(v[0]) + '">' + esc(v[1]) + '</option>').join('') +
      '</select>'
    )
  }
  const val = (id) => box.querySelector('#' + id).value
  const list = (a, fn) => a.map(fn).join('') || '<p>尚无记录</p>'
  const tile = (title, body) => '<section><h3>' + esc(title) + '</h3>' + body + '</section>'
  const go = (fn) => () => {
    box.close()
    fn()
  }
  const set = (i) => () => {
    reveal = []
    drawMessage = ''
    tab = i
    if (i===9)room40=0
    match = null
    notice = ''
  }
  const send = async (a, d = {}) => {
    const approval=Bazaar.review(m,student,a,d)
    if(approval&&!(await approval)){notice='已取消，未扣费';return}
    const r = await api(a, d)
    notice = r.message || '已完成'
    if (a === 'v4.draw') {
      const x = r.result
      notice =
        '获得 ' +
        x.item +
        (x.sealed ? ' · 已封存' : x.converted ? ' · 已分解为 ' + x.dust + ' 尘' : '') +
        (x.extra ? ' ＋ ' + cards[x.extra][0] : '')
    }
    if (a === 'v4.smelt')
      notice =
        (r.result.ok ? '炼成' : '未达目标') + ' · ' + r.result.item + ' · 净耗 ' + r.result.net + ' 尘 · +' + r.result.score + ' 分'
    if (a === 'v4.equip') notice = '出装已保存'
  }
  async function load() {
    m = (await api('v4.me')).result
    gear = [...m.gear]
    skills = [...m.skills]
    if (tab === 6) m.lots = (await api('v4.lots')).result
  }
  const save = () => send('v4.equip', { gear, skills })
  let reveal = [],
    drawMessage = ''
  function emblem(item) {
    const [q, f, k] = item.split('·'),
      gem = { 星: '#66ebef', 商: '#ff9264', 匠: '#c1a1ff' }[f],
      base = { 星: '#13546b', 商: '#883b2a', 匠: '#513473' }[f]
    const art = {
      冠:
        '<path d="M28 78L8 40 44 59 31 18 64 44 80 8 96 44 129 18 116 59 152 40 132 78 127 105Q80 95 33 105Z"/><path d="M14 45L54 73 36 28 71 62 80 16 89 62 124 28 106 73 146 45 128 84Q80 72 32 84Z" fill="#bd8036"/><path d="M32 90Q80 80 128 90M37 99Q80 89 123 99" fill="none"/><path d="M80 29L104 66 80 98 56 66Z" fill="#fff0b0"/><path d="M80 41L94 66 80 87 66 66Z" fill="' +
        gem +
        '"/><path d="M80 41V87L66 66Z" fill="#0005" stroke="none"/>',
      衣:
        '<path d="M55 14L15 29 4 69 36 80 46 56 35 107Q80 119 125 107L114 56 124 80 156 69 145 29 105 14 80 38Z"/><path d="M55 14L91 55 105 14 80 64Z" fill="#fff2c5"/><path d="M45 66H115V76H45Z" fill="#d99d49"/><circle cx="80" cy="71" r="8" fill="' +
        gem +
        '"/>',
      履:
        '<path d="M54 12L113 17 110 70Q130 82 148 68Q157 103 127 107H57L53 90 33 87 48 52Z"/><path d="M51 25L113 30M53 90Q132 105 148 83M44 65L107 51M40 77L108 62" fill="none" stroke-width="6"/><path d="M75 42L93 59 72 77 58 61Z" fill="' +
        gem +
        '"/>',
      佩:
        '<circle cx="80" cy="51" r="40"/><circle cx="80" cy="51" r="31" fill="' +
        gem +
        '"/><path d="M80 22L91 43 109 51 91 61 80 80 69 61 51 51 69 43Z"/><path d="M80 89L64 115H96Z" fill="#c34632"/>',
    }[k]
    return (
      '<svg viewBox="0 0 160 120" width="160" height="120" aria-hidden="true"><g stroke="#ffdc8b" stroke-linejoin="round" stroke-width="3" fill="' +
      base +
      '">' +
      art +
      '</g></svg>'
    )
  }
  let pool = 'hero'
  async function summon(n) {
    Journey.wake()
    reveal = []
    drawMessage = ''
    const main = box.querySelector('main')
    main.innerHTML = '<div class="unseal"><div class="dial40"><i></i>✦</div>星 图 展 卷</div>'
    box.scrollTop = 0
    try {
      const result = (await api(n === 1 ? 'v4.draw' : 'v4.ten', { pool })).result
      reveal = Array.isArray(result) ? result : [result]
      if(box.open) await Journey.show(main,district,reveal)
    } catch (e) {
      drawMessage = e.message
    }

  }
  function summonPage() {
    const cost = pool === 'hero' ? 2 : 1
    const colors = {
      'A+': '#72e9d5',
      D: '#dbdebc',
      C: '#97d6c4',
      SS: '#b7a2ff',
      SSR: '#ffd267',
      SSS: '#ddb2ff',
      S: '#88dbff',
      A: '#86eed5',
      B: '#dddace',
    }
    const hand = reveal
      .map((x, i) => {
        const [q, f, k] = x.item.split('·'),
          hero = x.hero != null
        return (
          '<div class="relicCard ' +
          (hero ? 'portraitCard ' : '') +
          (q === 'SSR' ? 'legend45' : '') +
          '" style="--rarity:' +
          colors[q] +
          ';--delay:' +
          i * 95 +
          'ms"><b>' +
          q +
          '</b>' +
          (hero ? '<div class="actor45">' + cast(x.hero, 1) + '</div>' : emblem(x.item)) +
          '<strong>' +
          esc(hero ? f : f + '系 · ' + k) +
          '</strong><small>' +
          (hero
            ? (x.had ? '重复 · ' : '解锁 · ') + '星印 +' + x.gain
            : x.converted
              ? '分解 +' + x.dust + ' 尘'
              : x.sealed
                ? '已封存'
                : '已入库') +
          (x.extra ? ' ＋ ' + cards[x.extra][0] : '') +
          '</small></div>'
        )
      })
      .join('')
    const swap = (v) => () => {
      pool = v
      reveal = []
      drawMessage = ''
    }
    const drawButton = (n) => {
      const tax = S.tax(m.spent, 10 * cost * n, m.levy)
      return btn(
        (n === 1 ? '单抽' : '十连抽') + ' · ' + cost * n + ' 券' + (tax ? ' + ' + tax + ' 税' : ''),
        () => summon(n),
        m.tickets < n * cost || m.coins < tax,
      )
    }
    return (
      '<div class="summon40">'+Journey.controls(btn)+'<div class="pool45">' +
      btn('群英 · 角色', swap('hero'), pool === 'hero') +
      btn('星铸 · 装备', swap('gear'), pool === 'gear') +
      '</div>' +
      (hand
        ? '<h2>本次所得</h2><div class="hand40 ' +
          (reveal.length === 1 ? 'single40' : '') +
          '">' +
          hand +
          '</div>'
        : pool === 'hero'
          ? '<div class="cast45">' +
            [0, 1, 3, 2]
              .map((h, i) => '<div class="actor45">' + cast(h, [2, 1, 3, 2][i]) + '</div>')
              .join('') +
            '</div><h2>群 英 入 卷</h2>'
          : '<div class="dial40"><i></i>' + emblem('SSR·星·冠') + '</div><h2>星 铸 万 象</h2>') +
      '<p>' +
      (drawMessage
        ? esc(drawMessage)
        : previewMode
          ? '离线试抽 · 刷新重置 · 个人进度 ' + m.low + '/60'
          : '全班共享机制 · ' +
            (m.personal ? '个人 ' + m.low + '/60 · 至少 SSS' : '无个人保底')) +
      '</p><div class="drawBtns">' +
      drawButton(1) +
      drawButton(10) +
      '</div><div class="shortcuts">' +
      btn('角色突破', set(10)) +
      btn('查看出装', set(3)) +
      btn('炼金', set(20)) +
      btn('赚学习券', set(0)) +
      '</div></div>' +
      tile(
        '招募说明',
        '两池共用保底，按抽数计，角色每抽 2 券也只计一次。四位角色各 25%，与品阶独立。首次招募解锁零星角色，重复只得星印。品阶只影响星印数量，SSR 不解锁专属形态。<p>' +
          S.grades.map((k) => k + ' ' + S.tier[k].stars).join(' · ') +
          ' 星印</p>突破至一至六星依次消耗 2 至 7 枚通用星印。每券按 10 通宝累计周消费，仅扣对应税额。本周计税消费 ' +
          m.spent +
          '。<br>' +
          btn(m.keep ? '保留重复件 · 已开' : '改为保留重复件', action('keep')) +
          btn('去交易行', set(15)),
      )
    )
  }
  const S = ShuRules
  let district = 0,
    uiVersion = 0
  const cast = (i, look) => portrait(Math.floor(i / 2), look, i % 2)
  const groups4 = [
    [
      '研习',
      'book',
      [
        ['本周任务', 0],
        ['专题史', 'chapters(2)'],
        ['学宫', 'academy()'],
        ['错题本', 'wrong()'],
        ['组卷练习', 'paper()'],
        ['当前史域', 'cityDomain'],
      ],
    ],
    [
      '角色',
      'dress',
      [
        ['人物与礼服', 10],
        ['万象衣橱', 22],['命轨',21],
        ['装备与幻化', 3],
        ['技能卡', 2],
        ['灵宠', 14],
        ['炼金', 20],
        ['招募', 1],
      ],
    ],
    [
      '商会',
      'coin',
      [
        ['市集', 5],
        ['交易行', 15],
        ['拍卖会', 6],
        ['商股与钱庄', 19],
      ],
    ],
    [
      '城邦',
      'hall',
      [
        ['议会', 7],
        ['国策', 16],
        ['博物馆',24],
        ['庄园',25],['公示',26],
      ],
    ],
    [
      '同窗',
      'flag',
      [
        ['同窗与约战', 4],
        ['拜访', 17],
        ['谏言堂', 13],
        ['信箱', 8],
        ['账户', 18],
        ['榜单', 12],
      ],
    ],
  ]
  window.group4 = (i) => {
    const panel = $('#shortcut4'),
      [title, icon, actions] = groups4[i]
    panel.innerHTML =
      '<header>' +
      I(icon) +
      title +
      '<button aria-label="关闭" onclick="this.closest(\'dialog\').close()">×</button></header><div>' +
      actions
        .map(
          ([label, to]) =>
            "<button onclick=\"this.closest('dialog').close();" +
            (typeof to === 'number'
              ? 'hall40(' + to + ')'
              : to === 'cityDomain'
                ? 'chapters(' + district + ')'
                : to) +
            '">' +
            label +
            '　›</button>',
        )
        .join('') +
      '</div>'
    panel.onclick = (e) => {
      if (e.target === panel) panel.close()
    }
    panel.showModal()
  }
  function lobby() {
    const x = m.ex,
      st = x.stats
    const self = m.citizens.find((v) => v.n === student),
      hero = figure3(self)
    const resource = (svg, val, label) =>
      '<span title="' + label + '">' + I(svg) + val + '<small>' + label + '</small></span>'
    const head = x.avatar
      ? '<img src="' + x.avatar + '">'
      : '<span class="av">' + ShituLook.markup(self, { avatar: true }) + '</span>'
    const link = (i, title, sub, icon) =>
      '<button onclick="hall40(' +
      i +
      ')">' +
      I(icon) +
      '<span>' +
      title +
      '<small>' +
      sub +
      '</small></span><b>›</b></button>'
    const idx = next(district),
      west = district === 1
    const indices = window.list(district),
      done = indices.filter((i) => p.best[i]?.stars).length,
      task = cfg?.task && levels[cfg.lesson] ? cfg.lesson : -1,
      study = m.lesson >= 0 ? m.lesson : task >= 0 ? task : idx,
      domain = ['中国史', '世界史', '专题史']
    const skybox =
      '<div class="heaven"><canvas id="banner4"></canvas></div><div class="orbit"><i></i><i></i></div><div class="courtLight"></div>'
    full(`<div id="palace" data-suit="${st.suit}" data-city="${district}" style="--element:${['#ffce82', '#ffce82', '#7bf3d4', '#85c9ff', '#cf9fff', '#ffbb44', '#f59678', '#ffe48b'][st.suit]}">
    ${skybox}
    <div class="hud">
     <button class="identity" onclick="hall40(10)">${head}<span>${esc(p.name)}<small>战力 ${st.power}　·　№ ${student}</small></span></button>
     <div class="wealth">${resource('coin', m.coins, '通宝') + resource('scroll', m.tickets, '学习券') + resource('rank', m.dust, '星尘').replace('undefined', '')}</div>
     <div class="tools"><button onclick="hall40(8)">${I('mail')}<span>信箱</span></button><button onclick="settings()">${I('gear')}<span>设置</span></button><a ${previewMode ? 'onclick="toast(\'离线体验不连接教师后台\')"' : 'href="/teacher-console.html" target="_blank" rel="noopener"'}>${I('mortar')}教师端</a></div>
    </div>
    <button class="news" onclick="hall40(13)">${I('flag')} ${esc(m.news[0] || '周三 22:00　双城拍卖会开放')}　›</button>
    <div class="hero40 ${x.heroes[x.hero]>=4?'asc7':''}" onclick="hall40(10)">${hero}</div><canvas id="embers"></canvas><button class="familiar5" aria-label="灵宠" onclick="hall40(14)">${pet5(self.showName||x.pet,self.showDye??x.dye,self.showStage)}</button>
    <section class="left40">
      <div class="chapter40"><small>史 途　/　${domain[district]}　${previewMode ? '· 离线体验' : ''}</small><h1>${west ? '西敏王城' : '大明京城'}</h1>
      <div class="regions"><button onclick="city(${district})">进入城中　›</button><button onclick="switchCity40()">切换至${west ? '京城' : '王城'}　⇄</button></div></div>
      <div class="plan4">
        <small>${domain[district]}　·　已通关 ${done} / ${indices.length}</small>
        <div class="track4"><i style="width:${(done * 100) / indices.length}%"></i></div>
        <button class="launch40" onclick="startLevel(${study})"><span>${m.lesson >= 0 ? '今日指定 · 双倍' : task >= 0 ? '本次任务' : '继续学习'}</span><strong>${domain[levels[study].g]}　${esc(levels[study].title)}</strong><b>›</b></button>
        <div class="study40"><button onclick="hall40(0)">周卷　${m.points}/12</button><button onclick="wrong()">错题　${weak(p).length}</button></div>
      </div>
    </section>
    <div class="right40"><button class="wish40" onclick="hall40(1)"><span>万象阁</span><small>角色 · 装备抽卡　›</small></button>
    ${link(11, '天梯赛', '实时排位', 'sword') + link(12, '风云榜', '战力 · 段位', 'rank') + link(13, '谏言堂', '建议 · 广播', 'pen')}
    </div>
    <div class="nametag" onclick="openStudio5()" role="button" tabindex="0" aria-label="分层试装" onkeydown="if(event.key==='Enter')openStudio5()"><small>✦　${self.cut?Tailor.types[self.cut[0]]:self.layered ? (x.hero===1?'锦绣双华':'典藏染色') : costumes[x.hero][x.look][0]}　✦</small><b>${S.names[x.hero]} · ${st.star} 星</b></div>
    <nav class="dock40" aria-label="大厅分组">${groups4.map(([title, icon], i) => '<button onclick="group4(' + i + ')">' + I(icon) + '<span>' + title + '</span><span class="up4">⌃</span></button>').join('')}</nav>
    <dialog id="shortcut4" aria-label="更多入口"></dialog>
    </div>`)
    const banner=$('#banner4')
    const bg=new Image()
    bg.onload=()=>{if(!banner.isConnected)return;banner.width=bg.width;banner.height=bg.height;banner.getContext('2d').drawImage(bg,0,0)}
    bg.onerror=()=>paintCity4(banner,west)
    bg.src=west?'/west.webp':'/jing.webp'
    ShituLook.hydrate(app)
    screen = 'home'
    app.dataset.route = 'home'
    const canvas = $('#embers'),
      c = canvas.getContext('2d'),
      w = (canvas.width = innerWidth),
      h = (canvas.height = innerHeight)
    const stars = Array.from({ length: 96 }, () => [
      Math.random() * w,
      Math.random() * h,
      Math.random() * 1.8 + 0.35,
    ])
    const loops = !matchMedia('(prefers-reduced-motion: reduce)').matches
    function spark(t) {
      if (!canvas.isConnected) return
      c.clearRect(0, 0, w, h)
      c.fillStyle = '#ffebac'
      c.shadowColor = '#ffad46'
      c.shadowBlur = 6
      stars.forEach(([x, y, r], i) => {
        c.globalAlpha = 0.45 + 0.4 * Math.sin(i + t * 0.002)
        c.beginPath()
        c.arc(x + 15 * Math.sin(i + t * 0.001), h - ((y + t * r * 0.017) % h), r, 0, Math.PI * 2)
        c.fill()
      })
      if (loops) requestAnimationFrame(spark)
    }
    spark(0)
  }
  window.openStudio5=()=>window.hall40(9,true)
  window.switchCity40 = () => {
    district = 1 - district
    lobby()
  }
  window.palace40 = async () => {
    if (!previewMode && !session) return home35()
    const v = ++uiVersion,
      ed = edition
    try {
      await load()
      if (v === uiVersion && ed === edition) lobby()
    } catch (e) {
      home35()
      toast(e.message)
    }
  }

  function forgePage() {
    const f = m.forge || {},
      last = f.last,
      opts = (a) => a.map((k) => [k, k])
    return (
      tile(
        '炼金工坊 · 定向铸造',
        menu('family3', opts(['星', '匠', '商'])) +
          menu('slot3', opts(['冠', '衣', '履', '佩'])) +
          S.furnaces
            .map(
              (r, i) =>
                '<p>' +
                btn(
                  (i === f.featured ? '本周推荐 · ' : '') + r.name + ' · ' + r.cost + ' 尘',
                  () => send('v4.smelt', { i, family: val('family3'), slot: val('slot3') }),
                  m.dust < r.cost,
                ) +
                ' 成功 ' +
                r.chance +
                '% 得 ' +
                r.win + '（' + S.forgeScore(m.week, i, true, f.legacy) + ' 分）' +
                '，失败得 ' +
                r.fail + '（' + S.forgeScore(m.week, i, false, f.legacy) + ' 分）' +
                '</p>',
            )
            .join('') +
          '星尘来自每周学习、到期订正和重复装备分解。必需先付足炉费。重复件自动分解，最多退回炉费减 1 尘。' +
          (last
            ? '<h3>上炉 · ' +
              (last.ok ? '成功' : '失败') +
              ' · ' +
              esc(last.item) +
              '</h3>返还 ' +
              last.dust +
              ' 尘，净耗 ' +
              last.net +
              ' 尘 · 本炉 ' + last.score + ' 分'
            : ''),
      ) +
      tile(
        '炼金周榜 · 取最高五炉',
        (f.legacy ? '本周沿用旧赛制，按产物 B / A / A+ / S / SS 计 3 / 4 / 5 / 6 / 7 分，推荐另加 1 分。下周启用新规则。' :
          '炼成依次得 8 / 16 / 40 分，失败均得 1 分。推荐炉每次另加 2 分。') +
          '周一清分，保留物品。<p>我的高分 ' +
          (f.top?.join('、') || '—') +
          '</p>' +
          list(
            f.rows || [],
            (r) =>
              '第 ' +
              r.rank +
              ' 名　' +
              esc(m.citizens.find((v) => v.n === r.n)?.name || '同窗') +
              '　' +
              r.score +
              ' 分<br>',
          ),
      ) +
      tile(
        '部位碎片 · 藏锋匣',
        '三枚同阶同部位碎片合成一件装备，使用上方所选系列。周奖兑换碎片另用于同窗页突破。<br>' +
          Object.entries(m.fragments || {})
            .map(([fragment, n]) =>
              btn(
                fragment + ' × ' + n,
                () => send('v4.redeem', { fragment, family: val('family3') }),
                n < 3,
              ),
            )
            .join(''),
      )
    )
  }
  function rewards3() {
    const g = m.goods || {},
      x = m.ex
    return tile(
      '周奖工坊 · 外观',
      '染料改变礼服下摆，展饰点亮拜访页，配饰券解锁裙摆、耳饰或团扇。双生契可获得系别染料。<br>' +
        ['染料', '星系染料', '匠系染料', '商系染料', '展柜饰品', '裙摆', '耳饰', '团扇']
          .map((item) => {
            const count = g[['裙摆', '耳饰', '团扇'].includes(item) ? '可选配饰券' : item] || 0
            return btn(
              item + ' × ' + count,
              action('decorate', { item }),
              !count || x.decor?.includes(item),
            )
          })
          .join('') +
        '<p>已使用 ' +
        esc(x.decor?.join('、') || '暂无') +
        '</p>',
    )
  }
  function page() {
    const self = m.citizens.find((x) => x.n === student)
    if(tab>=21)return Journey.page({m,p,student,tab,self,btn,menu,tile,action,set,send,val,go,pet5,face:cardFace,box,esc})
    if (tab === 20) return forgePage()
    if (tab >= 10) return extraPage()
    if (tab === 0)
      return (
        '<article><b>第 ' +
        esc(m.week) +
        ' 周</b><h2>' +
        m.points +
        ' <small>/ 12 点</small></h2><progress value="' +
        m.points +
        '" max="12"></progress><div class="tiers">' +
        [1, 3, 6, 9, 12]
          .map(
            (x, i) =>
              '<div class="' +
              (m.points >= x ? 'got' : '') +
              '">' +
              (m.points >= x ? '✓ ' : x + ' 点<br>') +
              ['20 通宝', '染料', '碎片', '展饰', '配饰券'][i] +
              '</div>',
          )
          .join('') +
        '</div></article>' +
        dailyPanel() +
        rewards3() +
        tile(
          '今日研习',
          '每轮至少 4 道有效题，每日最多 4 点。短回访可累计，周奖自动到账。关卡满分日榜前五各得 5 至 1 通宝，历史榜每周前三各得 6、4、2 通宝。<br>' +
            btn(
              '组卷练习',
              go(() => paper()),
            ) +
            btn(
              '到期回访',
              go(() => start({ type: 'review', due: true, g: 3 })),
            ) +
            (m.lesson >= 0
              ? btn(
                  '首通双倍 · ' +
                    ['中国史', '世界史', '专题史'][levels[m.lesson].g] +
                    ' · ' +
                    levels[m.lesson].title,
                  go(() => startLevel(m.lesson)),
                )
              : ''),
        ) +
        tile(
          '个人收藏',
          Object.entries(m.goods)
            .map(([k, v]) => esc(k) + ' × ' + v)
            .join(' · ') || '完成练习获得周奖',
        ) +
        tile(
          '往期周卷',
          list(m.history.slice(-5), (x) => '<p>' + esc(x.join(' · ')) + ' 点</p>'),
        )
      )
    if (tab === 1)
      return (
        summonPage() +
        tile(
          '常规概率',
          S.grades.map((g, i) => g + ' ' + S.odds(m.bonus.rate)[i] + '%').join(' · ') +
            '。' +
            (previewMode ? '离线仅模拟个人进度。' : 'SSR 有全班共享保底，不保证个人抽取次数。') +
            (m.personal
              ? '个人连续 59 抽未出 SSS 及以上，下一抽至少 SSS。当前 ' + m.low + ' 抽。'
              : '个人保底暂停，已保留 ' + m.low + ' 抽。') +
            '每抽另有 20% 机会附赠基础技能卡。<p>默认重复自动分解。开启保留后非 SSR 可转卖。D 至 SSR 依次返还 ' +
            S.refunds.map((x) => Math.ceil((x * m.bonus.dust) / 100)).join(' / ') +
            ' 星尘。</p>',
        ) +
        (m.sealed
          ? tile(
              '藏锋匣 · ' + m.sealed,
              menu(
                'frag',
                ['冠', '衣', '履', '佩'].filter((k) => !m.sealed.endsWith(k)).map((k) => [k, k]),
              ) + btn('换成同品阶碎片', () => send('v4.convert', { slot: val('frag') })),
            )
          : '') +
        tile(
          '碎片库',
          Object.entries(m.fragments || {})
            .map(([k, v]) => esc(k) + ' × ' + v)
            .join('、') || '使用藏锋匣封存重复件',
        ) +
        tile(
          '个人记录',
          list(
            m.draws,
            (x) =>
              '<p>' +
              stamp(x.at).replace('T', ' ') +
              '　' +
              esc(x.item) +
              (x.converted ? '　+' + x.dust + ' 尘' : '') +
              '</p>',
          ),
        )
      )
    if (tab === 2)
      return (
        tile(
          '技能槽 · ' + skills.length + ' / 2',
          '技能激活后持续 24 小时，生效中不能卸下。前六种可由招募附赠，全部可用星尘合成。单次触发卡生效后释放槽位。' +
            menu(
              'part',
              ['冠', '衣', '履', '佩'].map((x) => [x, '观星镜 · ' + x]),
            ),
        ) +
        Object.entries(cards)
          .map(([k, [name, cost, desc]]) => {
            const active = m.buffs[k] > m.now,
              on = skills.includes(k)
            return tile(
              name + ' × ' + (m.cards[k] || 0),
              desc +
                (active ? ' · 剩 ' + Math.ceil((m.buffs[k] - m.now) / 60000) + ' 分钟' : '') +
                '<br>' +
                btn('合成 ' + cost + ' 尘', () => send('v4.craft', { card: k }), m.dust < cost) +
                btn(
                  on ? '卸下' : '装入',
                  () => {
                    skills = on ? skills.filter((x) => x !== k) : skills.concat(k)
                    return save()
                  },
                  active || (!on && skills.length >= 2),
                ) +
                btn(
                  '启用',
                  () => send('v4.use', { card: k, slot: val('part') }),
                  !on || active || !m.cards[k],
                ),
            )
          })
          .join('')
      )
    if (tab === 3) {
      const trial = S.gearBonus(gear, m.buffs, m.now)
      return (
        tile(
          '试装效果',
          dress45({ ...self, cut:null, gear, skin: [], studio:null }, m.look, 170) +
            '试穿预览 · 设为幻化后应用<br>商系上衣为行动装配行商织金披风。旧版鞋履仍按兼容色显示。<br>四件最低 A 触发套装，最低 S 额外提升抽取率。<br>' +
            'SSR ' +
            S.odds(trial.rate).at(-1) +
            '% · 分解 ' +
            trial.dust +
            '% · 寄售费 ' +
            Math.max(2, m.fee - trial.discount) +
            '%<br>' +
            btn('保存出装', save) +
            btn('设为幻化', () => send('skin', { items: gear })) +
            '<p>展示外观 · ' +
            esc(m.skin?.join('、') || '跟随出装') +
            '</p>' +
            btn('去招募', set(1)) +
            btn('去拍卖', set(6)),
        ) +
        ['冠', '衣', '履', '佩']
          .map((part) =>
            tile(
              part,
              m.bag
                .filter((k) => k.endsWith(part))
                .map((k) =>
                  btn((gear.includes(k) ? '✓ ' : '') + k, () => {
                    const on = gear.includes(k)
                    gear = gear.filter((x) => !x.endsWith(part))
                    if (!on) gear.push(k)
                    return false
                  }),
                )
                .join('') || '暂无装备',
            ),
          )
          .join('')
      )
    }
    if (tab === 4)
      return (
        tile('同窗往来', btn('拜访同学', set(17)) + btn('寄信', set(8)) + btn('建议', set(13))) +
        tile(
          '个人练习 · 本周最佳',
          btn(
            '十题个人最好成绩',
            go(() => start({ type: 'ranked' })),
          ) +
            list(
              m.citizens
                .filter((x) => x.fair)
                .sort((a, b) => b.fair.right - a.fair.right || a.fair.time - b.fair.time),
              (x) => '<p>' + esc(x.name) + ' · ' + x.fair.right + '/10 · ' + x.fair.time + '秒</p>',
            ),
        ) +
        tile(
          '六小时异步约战 · 突破 ' + m.ascend + '/5',
          '每件装备 +1，激活技能每种 +2，宠物亲密度最多 +5，每次突破 +1。每答对一题得 10 分，另加最高连击数。<br>' +
            menu(
              'rival',
              m.citizens.filter((x) => x.n !== student).map((x) => [x.n, x.name]),
            ) +
            btn('发送挑战', () => send('challenge', { to: +val('rival'), g: 3, fun: true })) +
            btn(
              '对战厅',
              go(() => arena()),
            ) +
            btn('突破 · 1 碎片', () => send('ascend'), !m.goods['兑换碎片']),
        ) +
        tile(
          '茶楼建议',
          btn(
            '发言和回复',
            go(() => tea()),
          ) +
            list(
              m.suggestions,
              (x) =>
                '<p>' +
                esc(x.name) +
                '　' +
                esc(x.text) +
                btn(
                  '赞 ' + x.likes.length,
                  () => send('recommend', { id: x.id }),
                  x.likes.includes(student),
                ) +
                '</p>',
            ),
        ) +
        tile(
          '个人签名',
          esc(self.signature) +
            '<br><input id=sign40 maxlength=40 placeholder=公开签名>' +
            btn('更新', () => send('signature', { text: val('sign40') })),
        ) +
        tile(
          '我的名帖 · ' + p.name,
          '编号 ' +
            student +
            ' · ' +
            esc(self.petName || pets[p.estate.pet]) +
            ' · 最高连胜 ' +
            p.streak +
            ' · 徽章 ' +
            (p.streak >= 60 ? 'Ⅲ' : p.streak >= 30 ? 'Ⅱ' : p.streak >= 10 ? 'Ⅰ' : '未解锁') +
            '<br>' +
            btn(
              '联机论道',
              go(() => arena()),
            ) +
            btn(
              '同窗家园',
              go(() => visits(0)),
            ) +
            btn(
              '茶楼',
              go(() => tea()),
            ) +
            btn('风云榜', set(12)),
        ) +
        (m.hidden ? [] : ['points', 'power'])
          .map((k, i) =>
            tile(
              i ? '战力三甲' : '本周三甲',
              '<div class="tiers">' +
                [...m.citizens]
                  .sort((a, b) => b[k] - a[k])
                  .slice(0, 3)
                  .map(
                    (x, j) =>
                      '<div>' +
                      cardFace(x) +
                      '<b>第 ' +
                      (j + 1) +
                      ' 名</b><p>' +
                      esc(x.name) +
                      ' ' +
                      esc(x.signature) +
                      ' №' +
                      x.n +
                      '</p>' +
                      esc(x.petName || pets[x.pet]) +
                      ' · ' +
                      x[k] +
                      '<br>' +
                      esc(x.skin?.join(' ') || '') +
                      '</div>',
                  )
                  .join('') +
                '</div>',
            ),
          )
          .join('')
      )
    if (tab === 8)
      return (
        tile(
          '写信给同窗',
          m.citizens.some(v=>v.n!==student)?menu('mailTo',m.citizens.filter(v=>v.n!==student).map(v=>[v.n,'№'+v.n+'　'+v.name]))+
          '<br><textarea id="mailBody" rows="4" placeholder="写下想说的话，限140字" maxlength="140" aria-label="信件正文"></textarea><br>'+
          btn('寄信',async()=>{const text=val('mailBody').trim();if(!text)throw Error('请输入信件正文');await send('letter',{to:Number(val('mailTo')),text});if(!previewMode)notice='已寄给所选同窗'})+
          btn('屏蔽管理',set(17)):'等待同学入班，即可互寄信件。',
        ) +
        tile(
          '同窗与系统来信',
          list(m.mail, (x) => '<p>' + esc(x) + '</p>'),
        ) +
        tile(
          '跨设备恢复',
          '登录码等同于账号钥匙，仅在私人设备查看。' +
            btn('头像与口令', set(18)) +
            btn('查看登录码', () => {
              if (window.byNumber45) return alert('请继续使用学号与口令登录')
              alert(localStorage.getItem(AUTO_KEY))
              return false
            }),
        )
      )
    return more()
  }
  let guest = 0,
    match = null,
    answers = [],
    ladder = 'power',
    liveTimer = 0
  const action =
    (a, d = {}) =>
    () =>
      send('play.' + a, d)
  const badge = (w) =>
    w >= 60
      ? '钻石 · 竞赛之王 Ⅲ'
      : w >= 30
        ? '白银 · 竞赛之王 Ⅱ'
        : w >= 10
          ? '青铜 · 竞赛之王 Ⅰ'
          : w + ' / 10 连胜'
  const dailyPanel = () =>
    tile(
      '每日手册 · 今日 ' + m.ex.today + ' 轮',
      btn(m.ex.daily ? '已签到' : '签到 · 10 通宝 + 3 尘', action('daily'), m.ex.daily) +
        btn('完成两轮 · 1 券 + 20 通宝', action('mission'), m.ex.today < 2 || m.ex.mission) +
        '<p>北京时间周一零点周清 · ' +
        m.ex.season +
        ' 轮。每档领取 2 券和 3 星印。</p>' +
        Season.steps
          .map((i) =>
            btn(i + ' 轮', action('season', { i }), m.ex.season < i || m.ex.claims.includes(i)),
          )
          .join(''),
    )
  function figure3(v) {
    return ShituLook.markup(v)
  }
  function cardFace(v) {
    return '<div class="actor45">' + figure3(v) + '</div>'
  }
  async function live(a, d = {}) {
    if(a==='queue')d.protocol=2
    const result = await api('play.' + a, d)
    if (a === 'queue') answers = []
    if (result.match?.saved || result.match?.id !== match?.id) answers = result.match?.saved || []
    match = result.match || { state: 'idle' }
  }
  async function refreshLive() {
    if (!box.open || tab !== 11 || busy || previewMode) return
    busy = true
    try {
      await live('status')
      if (box.open && tab === 11) paint()
    } catch (e) {
      notice = e.message
      match = null
      if (tab === 11) paint()
    } finally {
      busy = false
    }
  }
  function livePage() {
    if (previewMode)
      return tile(
        '天梯 · 离线教学局',
        '联机时匹配两名同学，120 秒内完成同一份六题试卷。正确数优先，用时决胜。<br>' +
          btn(
            '练习六题',
            go(() => start({ type: 'paper', g: 3, n: 6 })),
          ) +
          btn('赛季榜', set(12)),
      )
    const v = match
    if (!v || v.state === 'idle' || v.state === 'done')
      return tile(
        '天梯 · '+Season.title(m.ex.rating)+' · ' + m.ex.rating + ' 分',
        (v?.state === 'done'
          ? (v.promoted?'<h2 class="rise11">晋级 · '+v.promoted+'</h2>':'')+'<p>'+(v.rated===false?'不计分 · ':'') +
            (v.winner === student ? '胜利' : v.winner ? '惜败' : '平局') +
            ' · ' +
            (v.score ?? '未交') +
            ' 对 ' +
            (v.otherScore ?? '未交') +
            '</p>'
          : '') +
          '120 秒同卷六题，答对数优先，同分用时短者胜。胜 +20，负 −12。角色属性不参与。排队 20 秒扩大范围，40 秒不限分。仅一方交卷则超时判胜，均未交不计分。每对每天前三场计分。周结按段位发 2～8 星尘，至少一场有效对局。' +
          '<br>' +
          btn('开始匹配', () => live('queue')) +
          btn('赛季榜', () => {
            ladder = 'rating'
            tab = 12
          }) +
          btn(
            '娱乐对战',
            go(() => arena()),
          ),
      )
    if (v.state === 'ready')
      return tile(
        '匹配成功 · ' + v.opponent,
        '双方准备后同步开题，剩余 ' +
          Math.ceil(v.remaining / 1000) +
          ' 秒。' +
          btn(v.ready ? '等待对手' : '准备', () => live('ready', { id: v.id }), v.ready),
      )
    if (v.state === 'waiting')
      return tile('正在等候同班对手', '队列保留 60 秒。' + btn('退出匹配', () => live('cancel')))
    const i = answers.length,
      q = v.questions[i]
    return (
      tile(
        '对手 · ' + v.opponent + '　' + Math.ceil(v.remaining / 1000) + ' 秒',
        '<p>对方表情　' +
          esc(v.emote || '—') +
          '</p>' +
          ['摸头', '加油', '佩服']
            .map((item) => btn(item, () => live('emote', { item, id: v.id })))
            .join(''),
      ) +
      tile(
        v.state === 'sent' ? '已交卷，等待对方' : q ? '第 ' + (i + 1) + ' 题' : '答题完毕',
        q
          ? '<p>' +
              esc(q.ask) +
              '</p>' +
              q.opts
                .map((opt, j) =>
                  btn(opt, () =>
                    live('pick', { id: v.id, index: i, j:q.ids?.[j]??j }).then(() => {
                      answers = match.saved
                    }),
                  ),
                )
                .join('')
          : v.state === 'sent'
            ? '双方交卷后公布结果'
            : btn('交卷', () => live('answer', { answers, id: v.id })),
      )
    )
  }
  async function saveAvatar() {
    const f = box.querySelector('#portraitFile').files[0]
    if (!f || f.type !== 'image/png' || f.size > 4 * 1024 * 1024) throw Error('请选择小于 4MB 的 PNG')
    const b = await createImageBitmap(f),
      l = Math.min(b.width, b.height),
      canvas = document.createElement('canvas')
    canvas.width = canvas.height = 80
    canvas.getContext('2d').drawImage(b, (b.width - l) / 2, (b.height - l) / 2, l, l, 0, 0, 80, 80)
    b.close()
    await send('play.avatar', { png: canvas.toDataURL() })
  }
  function extraPage() {
    const x = m.ex,
      st = x.stats,
      self = m.citizens.find((v) => v.n === student),
      v = m.citizens.find((v) => v.n === guest) || self
    const choose = (i) => () => {
      guest = i
      tab = 17
    }
    const face = (v) =>
      v.avatar
        ? '<img class="face45" src="' + esc(v.avatar) + '" alt="">'
        : '<span class="av face45">' + ShituLook.markup(v, { avatar: true }) + '</span>'
    if (tab === 19)
      return (
        tile(
          '双城商股 · 虚拟通宝',
          '仅供游戏内经营，每日北京时间零点随机变动 −5 至 +5，每种限十股。卖出扣 1 通宝并计经营税。<br>最近七个开市日的价格如下。',
        ) +
        ['织造局', '驿运社', '修复坊']
          .map((label, i) =>
            tile(
              label + ' · ' + m.quotes[i] + ' 通宝',
              m.chart.map((row) => row.prices[i]).join(' → ') +
                '<p>持有 ' +
                x.holdings[i] +
                ' 股</p>' +
                btn('买入一股', action('stock', { i, buy: true }), x.holdings[i] >= 10) +
                btn('卖出一股', action('stock', { i, buy: false }), !x.holdings[i]),
            ),
          )
          .join('') +
        tile(
          '钱庄 · 未还 ' + (x.debt || 0),
          '每周完成学习后可免息预支 50 通宝。之后每天前四轮有效练习每轮自动归还至多 5 通宝。<br>' +
            btn('预支 50', action('advance'), !!x.debt || x.borrowed || !x.today) +
            btn('提前还款', action('repay'), !x.debt),
        )
      )
    if (tab === 10)
      return (
        '<div class="heroSheet">' +
        cardFace(self) +
        '<div><h2>' +
        S.names[x.hero] +
        ' · ' +
        st.star +
        ' 星</h2><p>' +
        S.gifts[x.hero] +
        '</p>战力 ' +
        st.power +
        '　娱乐暴击 ' +
        st.crit +
        '%<br>学识 ' +
        st.knowledge +
        ' · 装备 ' +
        st.equipment +
        ' · 伙伴 ' +
        st.companion +
        ' · 专注 ' +
        st.focus +
        '/40<p>到期七天未清的错题每题暂减 4 专注，订正后恢复。</p>' +
        btn(
          '突破 · ' + (st.star + 2) + ' 星印',
          action('star',{level:st.star,hero:x.hero}),
          st.star >= 6 || x.materials < st.star + 2,
        ) +
        btn('命轨星图',set(21))+btn('招募', set(1)) +
        btn('万象衣橱',set(22))+btn('衣冠工坊',fit5) + btn('导出当前形象', () => ShituLook.save(self))+btn('战力明细',set(26)) +
        '</div></div>' +
        tile(
          '出战角色 · ' + x.materials + ' 星印',
          S.names
            .map((label, i) =>
              btn(
                label + (x.heroes[i] == null ? ' · 未招募' : ' ★' + x.heroes[i]),
                action('hero', { i }),
                i === x.hero || x.heroes[i] == null,
              ),
            )
            .join('') +
            '<p>万象阁只抽沈砚、沈知微、埃文、艾琳。另四人由万象衣橱常驻任务解锁。首次解锁零星，可用通用星印升至六星。每星 +18 战力，三星强化采集技能。</p>',
        ) +
        tile(
          '礼服与幻化',
          (x.hero>3?[]:costumes[x.hero])
            .map(([label], i) =>
              btn(
                label + ((i===4 ? x.heroes[x.hero]>=4 : x.skins.includes(i)) ? '' : ' · ' + i + ' 星'),
                action('look', { i }),
                x.look === i && !self.layered,
              ),
            )
            .join('') +
            '<p>四星可穿专属礼服。八位角色均可在万象衣橱混搭。清除衣橱幻化后，初始四人可回到原有工坊。</p>' +
            btn('分层试装',fit5) +
            btn('出装', set(3)),
        ) +
        tile(
          '名帖 · ' + p.name,
          face(self) +
            esc(self.signature || '尚未填写签名') +
            '<br>' +
            btn('头像与账户', set(18)) +
            btn('编辑签名', set(4)) +
            btn('查看主页', choose(student)),
        ) +
        tile(
          '荣誉 · ' + badge(x.best),
          '天梯历史最高连胜 ' + x.best + '。10 / 30 / 60 连胜对应青铜、白银、钻石。<br>'+
          [0,1,2,3].map(i=>btn(Season.medal(i),action('medal',{i}),x.medal===i||i>0&&x.best<Season.badges[i-1])).join('')+
          '<p>近周成绩</p>'+(x.seasonLog||[]).map(v=>v.week+' · '+v.rounds+' 轮 '+Season.title(v.rating)+' · 星尘 +'+v.dust).join('<br>'),
        )
      )
    if (tab === 11) return livePage()
    if (tab === 12) {
      const rows = [...m.citizens].sort((a, b) => b[ladder] - a[ladder])
      return (
        '<div class="wide45">' +
        btn(
          '战力榜',
          () => {
            ladder = 'power'
          },
          ladder === 'power',
        ) +
        btn(
          '天梯榜',
          () => {
            ladder = 'rating'
          },
          ladder === 'rating',
        ) +
        btn('学识榜',()=>{ladder='knowledge'},ladder==='knowledge')+
        btn(
          '周卷榜',
          () => {
            ladder = 'points'
          },
          ladder === 'points',
        ) +
        '</div>' +
        (m.hidden
          ? tile('议会改选', '改选期间暂停公布排名，结束后自动恢复。到议会登记参选。')
          : '<div class="pod45">' +
            [1, 0, 2]
              .filter((i) => rows[i])
              .map((i) => {
                const r = rows[i]
                return (
                  '<div class="place45 rank' +
                  i +
                  '">' +
                  cardFace(r) +
                  '<div class="pair45">' +
                  face(r) +
                  pet5(r.showName||r.petName,r.showDye??r.petDye,r.showStage) +
                  '</div>' +
                  '<b>' +
                  ['壹', '贰', '叁'][i] +
                  ' · ' +
                  esc(r.name) +
                  '</b><small>№ ' +
                  r.n +
                  '　' +
                  esc(r.showName||r.petName) + ' · '+(r.medal?Season.medal(r.medal):Season.title(r.rating)) +
                  '</small>' +
                  btn(r[ladder] + ' 分', choose(r.n)) +
                  (r.n===student?'':btn('赞',action('like',{to:r.n,i:0}))+btn('挑战',async()=>{await live('queue',{to:r.n});tab=11},previewMode))+
                  '</div>'
                )
              })
              .join('') +
            '</div>' +
            rows
              .slice(3)
              .map((z, j) => btn(j + 4 + '　' + z.name + ' · ' + z[ladder], choose(z.n)))
              .join(''))
      )
    }
    if (tab === 13)
      return (
        tile(
          '全班传音 · ' + (x.bag['传音符'] || 0) + ' 枚',
          '<input id="voice45" maxlength="60" placeholder="发布到本班大厅">' +
            btn('传音', () => send('play.broadcast', { text: val('voice45') })) +
            btn('购买传音符', set(15)) +
            list(m.news, (a) => '<p>' + esc(a) + '</p>'),
        ) +
        tile(
          '谏言堂 · 全班可见',
          '<input id="post45" maxlength="240" placeholder="建议或回复内容">' +
            btn('发布建议', () => send('post', { text: val('post45') })) +
            btn(
              '完整讨论',
              go(() => tea()),
            ),
        ) +
        list(m.suggestions, (z) =>
          tile(
            z.name,
            esc(z.text) +
              '<p>' +
              (z.replies || []).map((y) => esc(y.name) + ' · ' + esc(y.text)).join('<br>') +
              '</p>' +
              btn(
                '赞 ' + z.likes.length,
                () => send('recommend', { id: z.id }),
                z.likes.includes(student),
              ) +
              btn('回复', () => send('post', { id: z.id, text: val('post45') })),
          ),
        )
      )
    if (tab === 14)
      return '<div class="bond5">'+pet5(x.pet,x.dye,Familiars.active(x).stage)+'<div><small>随 行 灵 宠　/　'+(x.dye?'云锦装':'初始装')+'</small><h2>'+x.pet+'　·　亲密 '+x.bond+' / 25</h2>'+
        '<progress max="25" value="'+x.bond+'"></progress><p>每点亲密增加 4 战力。灵果与云锦鞍可在商会购入。</p>'+
        btn('进化与技能',set(23))+btn('喂灵果 × '+(x.bag.灵果||0),async()=>{await send('play.feed',{pet:x.pet,bond:x.bond});Journey.hit('feed')},!x.bag.灵果||x.bond>=25)+
        btn(x.dye?'已着云锦':'穿云锦鞍',action('dye',{pet:x.pet}),!x.bag.云锦鞍||x.dye)+btn('商会',set(15))+
        '</div></div>'+tile('十二生肖 · 已学习 '+p.estate.days+' 日',galleryPets5(x,0,12))+
        tile('东西方神兽 · 商会或交易行',galleryPets5(x,12,18))
    if (tab === 15) {
      const tradable = [
        ...new Set(
          m.bag
            .filter((k) => !m.gear.includes(k) && !k.startsWith('SSR'))
            .concat(Object.keys(x.bag).filter((k) => Object.hasOwn(S.goods,k)&&x.bag[k] > 0 && k !== x.pet && k!==x.showPet)),
        ),
      ]
      return (
        tile(
          '商会 · 每日限购',
          btn('钱庄与商股', set(19))+btn('成交与公示',set(26)) +
            '传音符每日 1 枚，其余商品各 5 件。<br>' +
            Object.entries(S.goods)
              .map(([k, v]) =>
                btn(k + ' ' + v + ' 宝 · 有 ' + (x.bag[k] || 0), action('shop', { item: k })),
              )
              .join(''),
        ) +
        tile(
          '装备与道具寄售',
          menu(
            'ware',
            tradable.map((k) => [k, k]),
          ) +
            '<input type="number" value="40" min="1" id="quote45">' +
            btn(
              '挂牌',
              () => send('play.list', { item: val('ware'), price: +val('quote45') }),
              !tradable.length,
            ) +
            btn('去织造赚钱', set(5)) +
            '<p>已穿戴物品不可出售。SSR 仅限万象阁和拍卖。此处成交即时结算。</p>',
        ) +
        tile(
          '交易行 · ' + m.exchange.length + ' 件',
          list(
            m.exchange,
            (z) =>
              '<p>' +
              esc(z.item) +
              ' · №' +
              z.n + '<br>卖方费率 '+(z.fee??m.marketFee??m.fee)+'% · '+Bazaar.average(m,z.item)+'<br>'+Bazaar.origin(z.item)+'<br>'+
              btn(
                z.n === student ? '撤回' : '买入 ' + z.price + ' 通宝',
                action('trade', { id: z.id }),
              ) +
              '</p>',
          ),
        ) +
        tile(
          '庄园与展馆养护',
          '本周自选养护，费用进入国库，每日前四轮有效练习另得 2 通宝。' +
            btn(
              '养护 ' + (p.estate.level * 3 + p.estate.restored.length * 2) + ' 通宝',
              action('maintenance'),
              x.maintain,
            ),
        )
      )
    }
    if (tab === 16)
      return (
        tile(
          '国策 · 国库 ' + m.treasury,
          btn('国库与公职记录',set(26))+'有效国策 · ' +
            (m.policies.join('、') || '暂无') +
            '<p>书院（练习 +3）→ 济困（余额不足 150 者 +15）<br>通商（交易费 −1%）→ 工坊（回收 +4）</p>' +
            ['书院', '济困', '通商', '工坊']
              .map((kind) => btn('提案 · ' + kind, action('propose', { kind })))
              .join('') +
            btn('议会', set(7)),
        ) +
        tile(
          '财政预算 · 首相或财政大臣',
          '经营收入税率（四档）<br><input id="tax45" value="' +
            m.rates.join(',') +
            '"><br>消费税基准 % <input id="levy45" type="number" value="' +
            m.levy +
            '"><br>公职日薪 <input id="pay45" type="number" value="' +
            m.salary +
            '">' +
            btn('提交税制表决', () =>
              send('play.propose', {
                kind: '税制',
                rates: val('tax45').split(',').map(Number),
                rate: +val('levy45'),
                salary: +val('pay45'),
              }),
            ) +
            '<p>周消费超过 50、300、1000 的部分各叠加一档。议案需三分之一出席且过半赞成。</p>',
        ) +
        tile(
          '表决 · 24 小时',
          m.bill
            ? m.bill.kind +
                ' ' +
                (m.bill.kind === '税制'
                  ? m.bill.rates.join('/') + ' · 消费 ' + m.bill.rate + '% · 日薪 ' + m.bill.salary
                  : '') +
                '<br>' +
                btn('赞成', action('ballot', { yes: true })) +
                btn('反对', action('ballot', { yes: false }))
            : '暂无待表决议案',
        ) +
        tile(
          '监察 · ' + m.cases.length + ' 案复核中',
          '检察官可直接调查普通职位。首相、财政、议长及检察官涉案须两名独立联署。' +
            m.gifts
              .filter((g) => g.conflict)
              .map((g) => btn('立案 №' + g.id, action('investigate', { id: g.id })))
              .join('') +
            (m.knowledge
              ? '<p>知情记录　' +
                m.knowledge.map(([n, b]) => '№' + n + (b ? ' 有记录' : ' 未见记录')).join('　') +
                '</p>'
              : ''),
        )
      )
    if (tab === 17)
      return (
        tile(
          '拜访 · ' + v.name,
          '<div class="visitor5">'+cardFace(v)+pet5(v.showName||v.petName,v.showDye??v.petDye,v.showStage)+'</div>'+
          (v.decor?.includes('展柜饰品') ? '<h3>✦ 金缕雕花展柜 ✦</h3>' : '') +
            face(v) +
            esc(v.signature) +
            '<br>好感 ' +
            v.favor +
            ' · 庄园 ' +
            v.level +
            ' 级 · ' +
            esc(v.showName||v.petName) +
            '<br>' +
            btn(m.blocked?.includes(v.n)?'解除屏蔽':'屏蔽互动', action('block',{to:v.n,on:!m.blocked?.includes(v.n)}),v===self)+
            ['主页', '着装', '庄园']
              .map((l, i) => btn(l + ' 赞 ' + v.likes[i], action('like', { i, to: v.n }), v === self))
              .join('') +
            btn(
              '入园',
              go(() => visits(m.citizens.filter((z) => z.n !== student).indexOf(v))),
              v === self || previewMode,
            ),
        ) +
        tile(
          '藏品展柜 · ' + v.restored.length + ' 件',
          (v.contest && v !== self
            ? btn('挑战 · 借展一小时', action('raid', { to: v.n }), !x.contest || x.safe || x.raided)
            : '') +
            (v.restored.map((j) => '<div>' + relic35(j, true) + esc(artifact(j)) + '</div>').join('') ||
              '尚未修复藏品'),
        ) +
        tile(
          '互动 · 商会购入',
          ['鲜花', '鸡蛋', '草鞋']
            .map((item) =>
              btn(item + ' × ' + (x.bag[item] || 0), action('send', { item, to: v.n }), v === self),
            )
            .join('') + btn('去商会', set(15)),
        ) +
        tile('同窗名册', m.citizens.map((z) => btn(z.name, choose(z.n))).join(''))
      )
    return (
      tile(
        '头像 · 学号 ' + student,
        face(self) +
          '<p>将 PNG 居中裁成正方形，以 80 × 80 上传，同班可见。</p><input type="file" accept="image/png" id="portraitFile">' +
          btn('使用头像', saveAvatar),
      ) +
      tile(
        '换设备登录',
        '设置后可用学号与口令登录。请勿与同学共享口令。' +
          (x.hasPass ? '<input type="password" id="old45" placeholder="旧口令">' : '') +
          '<input type="password" id="pass45" autocomplete="new-password" placeholder="8 至 80 位新口令">' +
          btn(
            '保存口令',
            () => send('play.pass', { old: x.hasPass ? val('old45') : '', pass: val('pass45') }),
            previewMode,
          ),
      )
    )
  }

  function more() {
    const price = () => +val('price40'),
      field = '<input aria-label="价格" id="price40" type="number" min="1" max="100000" value="20">'
    const act =
      (a, d = {}) =>
      () =>
        send(a, d)
    if (tab === 5)
      return (
        tile('商会与交易行', btn('装备 · 宠物 · 道具', set(15))) +
        tile(
          '织造局 · 桑麻 ' + m.fiber + '　织锦 ' + m.cloth,
          '每轮有效练习得桑麻，2 份加工成 1 匹织锦。<br>' +
            btn('织造', act('weave'), m.fiber < 2) +
            btn(
              '官营回收 ' + (m.policies.includes('工坊') ? 16 : 12) + ' 通宝',
              act('recycle'),
              !m.cloth,
            ),
        ) +
        tile(
          '挂牌 · 成交费 ' + m.fee + '%',
          '本周经营收入 ' +
            m.income +
            ' 通宝。超过 1000 开始计税。<br>' +
            field +
            btn('挂牌织锦', () => send('sell', { price: price() }), !m.cloth || !m.market),
        ) +
        tile(
          '交易行',
          list(
            m.listings.sort((a, b) => Number(b.owner === m.feature) - Number(a.owner === m.feature)),
            (x) =>
              '<p>№' +
              x.owner +
              ' · 织锦 · ' +
              x.price +
              ' 通宝 ' +
              (x.owner === student
                ? btn('撤下', act('unsell', { id: x.id }))
                : btn('购买', act('buy', { id: x.id }))) +
              '</p>',
          ),
        ) +
        tile(
          '待收货 · 10 分钟后自动确认',
          list(
            m.sales,
            (x) =>
              '<p>织锦 ' +
              x.price +
              ' 通宝 ' +
              (x.buyer === student
                ? btn('确认', act('confirm', { id: x.id })) + btn('退款', act('refund', { id: x.id }))
                : '等待买家') +
              '</p>',
          ),
        )
      )
    if (tab === 6)
      return (
        tile(
          '周三拍卖 · 北京时间',
          '周二 18:00 开放最高价委托。'+Bazaar.windowText(m)+' 现场竞拍，结束即结算。冻结最高价与税额上限，次高价加一成交，同价先到优先。<br>' +
            field +
            ' 底价或最高委托价<br>' +
            menu(
              'lotitem',
              m.bag.filter((x) => !m.gear.includes(x)).map((x) => [x, x]),
            ) +
            btn('寄售锁单', () => send('consign', { item: val('lotitem'), price: price() })),
        ) +
        tile(
          '展示位 · '+Bazaar.windowText(m)+' 开场取前六',
          '仅提升展示顺序。未购席也可寄售、委托和竞拍。按出价收费，落选退回。<br>'+
          btn('预拍席位 · 已冻结 ' + m.seat, () => send('play.seat', { price: price() }), m.seatClosed) +
            ' ' +
            m.citizens
              .filter((x) => x.stand)
              .map((x) => esc(x.name))
              .join('、'),
        ) +
        list(
          m.lots.sort((a, b) => Number(b.id === m.firstLot) - Number(a.id === m.firstLot)||Number(m.seats?.includes(+b.owner)||false)-Number(m.seats?.includes(+a.owner)||false)),
          (x) =>
            tile(
              x.item + ' · 底价 ' + x.min,
              (m.seats?.includes(+x.owner)?'✦ 展示席 · ':'')+(x.owner ? '寄售 №' + x.owner : '系统轮换') +
                ' · 费率 ' +
                x.fee +
                '%<br>' +
                (x.status === 'closed'
                  ? x.price
                    ? '成交 ' + x.price
                    : '流拍'
                  : '已出价 ' +
                    x.bidders +
                    ' 人 · 我冻结 ' +
                    x.myBid +
                    '<br>' +
                    btn('提交最高价', actBid(x), m.now < x.start || String(student) === x.owner) +
                    (m.roles['商务'] === student ? btn('优先展示', act('priority', { id: x.id })) : '')),
            ),
        )
      )
    function actBid(x) {
      return () => send('v4.bid', { lot: x.id, amount: price() })
    }
    return governance()
  }
  function governance() {
    const to = () => +val('person'),
      act =
        (a, d = {}) =>
        () =>
          send(a, d)
    const people = menu(
      'person',
      m.citizens.filter((x) => x.n !== student).map((x) => [x.n, '№' + x.n + ' ' + x.name]),
    )
    if (tab === 9) return museum()
    const my = (k) => m.roles[k] === student
    return (
      tile(
        '任期与提案',
        '个人职务 · ' +
          (m.job || m.roleNames.find(my) || (m.pm === student ? '首相' : '学子')) +
          '<p>党内意向 · ' +
          esc(m.agenda || '暂无') +
          '</p>' +
          (my('党鞭')
            ? '<input id="agenda" placeholder="党内提案">' +
              btn('发布意向', () => send('agenda', { text: val('agenda') }))
            : '') +
          (my('商务')
            ? menu(
                'propFee',
                [2, 3, 4, 5].map((x) => [x, x + '%']),
              ) + btn('拟定费率', () => send('feePlan', { fee: +val('propFee') }))
            : '') +
          (m.feePlan ? '待议费率 ' + m.feePlan + '%' : '') +
          (my('人事') ? btn('提名下方选中的同窗为书记员', () => send('nomination', { to: to() })) : '') +
          (m.pm === student && m.nomination
            ? btn('聘任书记员 №' + m.nomination.to, act('hire', { to: m.nomination.to }))
            : '') +
          (m.job ? btn('领取薪资', act('wage')) : ''),
      ) +
      tile(
        '议事厅 · ' + m.count + ' 人　国库 ' + m.treasury,
        '周一 20:00 交接 · ' +
          (m.pm ? '首相 №' + m.pm : '看守政府') +
          '<br>' +
          (m.revote?'<p>改选登记中。还余 '+Math.max(0,Math.ceil((m.revote-m.now)/60000))+' 分钟。已入会议员自动登记，可退出。满五人按战力取前 2/3，向上取整且至少五席。战力相同先入会者优先，第一名任首相。</p>':m.closedRoll?'<p>改选席位已确定，周一 20:00 后恢复自由加入。</p>':'')+
          btn(m.member ? '退出议会' : '加入议会',async()=>{if(m.closedRoll&&m.member&&!confirm('退出后要到周一交接后方可重新加入，仍要退出吗？'))return;await send(m.member?'v4.leave':'v4.join')},m.closedRoll&&!m.member)+
          (m.pm===student?btn('解散议会',async()=>{if(confirm('确认解散议会？清空现任职位、选票与待决议案。暂停排名，开放最多 12 小时的战力改选。'))await send('dissolve')}):'') +
          btn(
            '党派与联盟',
            go(() => election()),
          ) +
          btn(
            '内阁',
            go(() => council(0)),
          ) +
          btn(
            '王城政务',
            go(() => council(1)),
          ) +
          (m.voting
            ? btn('参选', act('candidate'), m.candidates.includes(student)) +
              m.candidates
                .map((n) => btn('投票 №' + n, act('elect', { to: n }), n === m.choice))
                .join('')
            : '') +
          (m.motion
            ? '<p>费率提案 ' +
              m.motion.fee +
              '% · 名册已锁定</p>' +
              [true, false]
                .map((yes) => btn(yes ? '赞成' : '反对', act('v4.vote', { motion: m.motion.id, yes })))
                .join('')
            : '<p>现行成交费 ' + m.fee + '%</p>') +
          (my('议长')
            ? menu(
                'fee',
                [2, 3, 4, 5].map((v) => [v, v + '%']),
              ) + btn('发起表决', () => send('motion', { fee: +val('fee') }))
            : '') +
          btn('国策与财政表决', set(16)) +
          (Object.values(m.roles).includes(student) ? btn('领取薪资', act('wage')) : ''),
      ) +
      tile(
        '同窗往来',
        people +
          '<br><input id="letter" placeholder="写一封信" maxlength="140">' +
          btn('寄信', () => send('letter', { to: to(), text: val('letter') })) +
          btn('全班广播', () => {
            if (confirm('将内容发给本班所有学生？'))
              return send('play.broadcast', { text: val('letter') })
          }) +
          ['🥚', '🩴', '🌸'].map((v) => btn(v, () => send('letter', { to: to(), text: v }))).join('') +
          '<br><input type="number" value="5" id="gift">' +
          btn('送出通宝', () => send('gift', { to: to(), amount: +val('gift') })) +
          (m.pm === student
            ? '<br>' +
              menu(
                'role',
                m.roleNames.map((x) => [x, x]),
              ) +
              btn('任命', () => send('appoint', { role: val('role'), to: to() }))
            : '') +
          (my('商务')
            ? menu(
                'cap',
                [3, 4, 5, 6].map((v) => [v, '限挂 ' + v]),
              ) + btn('设置限额并推荐', () => send('commerce', { limit: +val('cap'), to: to() }))
            : '') +
          '<p>' +
          Object.entries(m.roles)
            .map(([k, v]) => k + ' №' + v)
            .join('　') +
          '</p>',
      ) +
      tile(
        '往来记录与调查',
        list(
          m.gifts,
          (x) =>
            '<p>№' +
            x.from +
            ' → №' +
            x.to +
            ' · ' +
            x.amount +
            ' 通宝</p>' +
            (!x.accepted && x.to === student
              ? [true, false]
                  .map((yes) => btn(yes ? '收取' : '拒收', act('respond', { id: x.id, yes })))
                  .join('')
              : x.conflict
                ? btn('联署 ' + x.sign.length + '/2', act('sign', { id: x.id })) +
                  (my('议长') ? btn('复核追缴', act('review', { id: x.id })) : '')
                : x.accepted
                  ? '已收取'
                  : '待处理'),
        ),
      )
    )
  }
  let room40 = 0,
    zoom = false,
    look = [0, 0, 0, 0],
    proof = ''
  function gallery45() {
    const x = m.ex,
      e = p.estate
    return (
      tile(
        '巡展 · ' + e.restored.length + ' / 24',
        '修复后可展出。双方都开放挑战时，来访者每天可以借走一件展品一小时，到时自动返还。安保有效至本周结束。' +
          '<br>' +
          btn(x.contest ? '关闭挑战' : '开放挑战', action('open'), !e.restored.length || x.safe) +
          btn(x.safe ? '安保生效中' : '安保 · 10 通宝', action('defend'), x.safe) +
          btn('参观同窗', set(17)) +
          (x.loan ? '<p>限时展出 · ' + esc(artifact(x.loan.i)) + '</p>' : '') +
          (x.lost ? '<p>外借中 · ' + esc(artifact(x.lost.i)) + '</p>' : ''),
      ) +
      tile(
        '馆藏图录 · 按关卡解锁',
        '<div class="relicGrid">' +
          levels
            .map((l, i) =>
              btn(
                (e.restored.includes(i) ? '◆ ' : e.relic.includes(i) ? '◇ ' : '') + artifact(i),
                () => {
                  exhibit = i
                  room40 = 4
                },
              ),
            )
            .join('') +
          '</div>',
      )
    )
  }
  let exhibit = 0
  function cabinet45() {
    const i = exhibit,
      l = levels[i],
      e = p.estate,
      fixed = e.restored.includes(i)
    return (
      '<article>' +
      relic35(i, fixed) +
      '<h2>' +
      esc(artifact(i)) +
      '</h2>' +
      esc(l.title) +
      '　·　' +
      (fixed ? '已修复' : e.relic.includes(i) ? '待修复' : '通关后入藏') +
      '</article>' +
      tile(
        '史料线索',
        l.rows
          .slice(0, 3)
          .map((r) => '<p>' + esc(r[0]) + ' · ' + esc(r[1]) + '<br>' + esc(r[2]) + '</p>')
          .join('') +
          btn(
            '挑战关联关卡',
            go(() => startLevel(i)),
          ) +
          btn(
            '修复 · 18 宝',
            () => send('act', { op: 'estate', v: { g: 0, action: 'restore', i } }),
            fixed || !e.relic.includes(i),
          ) +
          btn(
            '设为主展品',
            () => send('act', { op: 'estate', v: { g: 0, action: 'display', i } }),
            !fixed || m.ex.lost?.i === i,
          ) +
          btn('返回图录', () => {
            room40 = 0
          }),
      )
    )
  }
  let studio5=[0,0,0,0,0], studioHero=-1
  function fit5(){
    const v=m.citizens.find(a=>a.n===student)
    if(v.hero>3||v.cut){tab=22;return}
    const model=ShituLook.model(v)
    const [hair,crown,coat,shoes,pin]=ShituA3.colors(model)
    look=[hair,crown,coat,shoes]
    studio5=[pin,+model.skirt,+model.earrings,+model.fan,+!!model.dye]
    studioHero=model.characterId
    tab=9
    room40=3
  }
  function atelier5(){
    const src=m.citizens.find(a=>a.n===student)
    if(studioHero!==m.ex.hero) fit5()
    const v={...src,studio:studio5}, master=m.ex.hero===1, unlock=src.decor||[]
    const pair=(label,data,key,text)=>btn(label+'　'+text[data[key]],()=>{data[key]^=1})
    const optional=['裙摆','耳饰','团扇','染料'].map((n,i)=>{
      const ok=i===3?unlock.some(k=>k.endsWith('染料')):unlock.includes(n)
      const label=master?n:['下摆','颈饰','袖口','染料'][i]
      return ok?pair(label,studio5,i+1,['原色','异色']):btn(label+' · 未解锁',()=>{},true)
    }).join('')
    return '<div class="atelier5"><div class="stage5">'+ShituLook.markup(v,{preview:look})+
      '</div><div class="tools5"><small>衣 冠 工 坊　 /　'+(master?'锦绣双华':'典藏染坊')+'</small><h2>'+S.names[studioHero]+
      '</h2><p>'+(master?'点按部位，混搭朱锦与月白。':'在已穿礼服上分区染色，切换礼服可还原。')+' 仅改变外观，不影响战力。</p>'+
      '<div class="switches5">'+
      pair('发色',look,0,['墨棕','藤紫'])+
      pair('头饰',look,1,master?['金凤','银蝶']:['原色','鎏金'])+
      pair('上衣',look,2,master?['朱锦','月白']:['原色','青碧'])+
      pair('鞋履',look,3,master?['赤金','霁蓝']:['原色','琥珀'])+
      pair('腰佩',studio5,0,master?['暖玉','冰玉']:['原色','金缕'])+
      optional + btn('还原试穿',fit5)+'</div>'+
      (m.crown==='ready'?btn('领取并戴上初学冠',async()=>{await send('crown');look[1]=1}):'')+
      '<p>周卷奖励可解锁配饰和染料。选择「设为幻化」可改回装备外观。</p>'+
      '<div class="finish5">'+btn('保存形象',async()=>{await send('look',{look,studio:studio5});notice='已保存 · 大厅、名帖与领奖台同步显示'})+
      btn('导出 PNG',()=>export40(look,v))+btn('周卷',set(0))+btn('离开',()=>{room40=0;tab=10})+'</div></div></div>'
  }
  function pet5(name,dye=false,stage=2){
    if(stage!==2)return Familiars.sprite(name,stage,dye)
    const i=S.beasts.indexOf(name)
    if(i<0)return ''
    const n=i%12,cols=i>=12?3:4,rows=i>=12?2:3
    return '<span role="img" aria-label="'+name+'" class="spirit5 '+(i>=12?'myth5':'sign5')+(dye?' silk5':'')+
      '" style="background-position:'+((n%cols)*100/(cols-1))+'% '+(Math.floor(n/cols)*100/(rows-1))+'%"></span>'
  }
  function galleryPets5(x,from,to){
    return '<div class="kennel5">'+S.beasts.slice(from,to).map((k,j)=>{
      const i=from+j, ready=i<12?(i<p.estate.days||k==='兔'):x.bag[k]>0
      const note=x.pet===k?'随行中':ready?'带上它':i<12?'学习 '+(i+1)+' 日':S.goods[k]+' 通宝'
      return '<button class="'+(x.pet===k?'active5':'')+'" '+(!ready||x.pet===k?'disabled':'')+' data-i="'+
        (actions.push(action('pet',{item:k}))-1)+'">'+pet5(k,x.petBook[Voyage.petId(k)].dye,x.petBook[Voyage.petId(k)].stage)+'<b>'+k+'</b><small>'+note+'</small></button>'
    }).join('')+'</div>'
  }

  function museum() {
    if (room40 === 4) return cabinet45()
    if (!room40)
      return (
        '<article><img src="/ding.webp"><h2>双城典藏</h2>常设展　／　青铜与礼制<br>' +
        btn('进入博物馆',set(24))+btn('走入青铜展室', () => {
          room40 = 1
        }) +
        '</article>' +
        gallery45() +
        tile(
          '生肖伙伴 · 每个学习日解锁一位',
          '鼠牛虎兔龙蛇马羊猴鸡狗猪'
            .split('')
            .map((k, i) =>
              btn(
                (m.zodiac === i ? '✓ ' : '') + k + ' · ' + '星匠商'[i % 3],
                () => send('zodiac', { i }),
                p.estate.days <= i,
              ),
            )
            .join(''),
        ) +
        tile(
          '馆藏修复',
          p.estate.restored.length +
            ' 件已修复 · 完成历史关卡获得藏品。<br>' +
            btn(
              '旧家园',
              go(() => estate()),
            ) +
            btn(
              '宠物与喂养',
              go(() => estate(1)),
            ),
        ) +
        tile(
          '衣冠工坊',
          '衣冠混搭 · 分区染色 · 透明立绘导出。<br>' +
            btn('开始试装',fit5) +
            btn(
              '查看典藏立绘',
              go(() => ward(0)),
            ),
        ) +
        tile(
          '重温入城故事',
          btn(
            '京城',
            go(() => intro40(0)),
          ) +
            btn(
              '王城',
              go(() => intro40(1)),
            ),
        )
      )
    if (room40 === 1)
      return (
        '<article><img src="/ding.webp"><h2>青铜展室</h2>第一柜 · 兽面铜鼎<br>' +
        btn('走近展柜', () => {
          room40 = 2
        }) +
        btn('离开展室', () => {
          room40 = 0
        }) +
        '</article>'
      )
    if (room40 === 2)
      return (
        '<article><img style="width:' +
        (zoom ? '85' : '30') +
        '%;max-height:320px;filter:' +
        (p.estate.restored.includes(0) ? 'none' : 'sepia(.8) brightness(.72)') +
        '" src="/ding.webp"><h2>兽面铜鼎</h2>' +
        (p.estate.restored.includes(0) ? '已修复' : '待修复') +
        '<br>' +
        btn('切换放大', () => {
          zoom = !zoom
        }) +
        btn(
          '修复 · 18 通宝',
          async () => {
            await send('act', { op: 'estate', v: { action: 'restore', i: 0, g: 0 } })
          },
          !p.estate.relic.includes(0) || p.estate.restored.includes(0),
        ) +
        '</article>' +
        tile(
          '读证据',
          '西周贵族墓葬中常见成组排列的鼎，不同身份的墓主所用鼎的数量和规格有别。<p>据此可以推断，鼎还具有哪种作用？</p>' +
            ['标示礼制等级', '记录天文历法', '统一各地货币']
              .map((v, i) =>
                btn(v, () => {
                  proof = i ? '再看不同身份与数量的关系。' : '正确。列鼎反映了当时的等级秩序。'
                }),
              )
              .join('') +
            '<p>' +
            proof +
            '</p>' +
            btn(
              '关联关卡',
              go(() => startLevel(0)),
            ) +
            btn('回展厅', () => {
              room40 = 0
              proof = ''
            }),
        )
      )
    return atelier5()
  }
  function paint() {
    clearTimeout(liveTimer)
    if (tab === 11 && !previewMode && (!match || !['idle', 'done'].includes(match.state)))
      liveTimer = setTimeout(refreshLive, 1250)

    actions = []
    box.classList.toggle('journey',tab>=21)
    box.classList.toggle('summoning', tab === 1)
    box.innerHTML =
      '<header><b>史途　／　双城周议 <small>Beta 2 · 01</small></b>' +
      menu(
        'jump45',
        tabs.map((name, i) => [i, name]),
      ) +
      btn('回大厅', go(home)) +
      '</header><nav>' +
      tabs.map((x, i) => btn(x, set(i), i === tab)).join('') +
      '</nav><div class="wallet">通宝 ' +
      m.coins +
      '　 学习券 ' +
      m.tickets +
      '　 星尘 ' +
      m.dust +
      '</div>' +
      (notice ? '<aside>' + esc(notice) + '</aside>' : '') +
      '<main>' +
      page() +
      '</main>'
    ShituLook.hydrate(box)
    Journey.after(box,tab,m)
    const jump = box.querySelector('#jump45')
    jump.value = String(tab)
    jump.onchange = () => box.querySelectorAll('nav button')[+jump.value].click()
    const nav = box.querySelector('nav'),
      active = nav.querySelector(':disabled')
    if (active) nav.scrollLeft = active.offsetLeft - nav.clientWidth / 2 + active.offsetWidth / 2
  }
  box.onclick = async (e) => {
    const b = e.target.closest('button')
    if (!b || busy) return
    Journey.wake()
    busy = true
    const old = tab,
      y = box.scrollTop
    notice = ''
    try {
      const v = actions[b.dataset.i]()
      if (v?.then) {
        await v
        await load()
      } else if (old !== tab) await load()
    } catch (e) {
      notice = e.message
      tab = old
    } finally {
      busy = false
      if (box.open) {
        paint()
        box.scrollTop = tab !== 1 && old === tab ? y : 0
      }
    }
  }
  return async (i = 0, studio = false) => {
    if (!session) return enroll40()
    reveal = []
    drawMessage = ''
    tab = i
    if (i===9)room40=0
    match = null
    notice = ''
    try {
      await load()
      if(studio)fit5()
      box.showModal()
      paint()
    } catch (e) {
      toast(e.message)
    }
  }
})()
window.hall40 = hall40
function avatar40([hair, hat, coat, boot], height = 260) {
  const robe = coat ? '#9d4233' : '#267478',
    shoes = boot ? '#84452b' : '#182939'
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" height="' +
    height +
    '" style="display:block;margin:auto;max-width:100%"><ellipse cx="100" cy="281" rx="68" ry="7" fill="#40281c" opacity=".17"/><g stroke="#352b29" stroke-width="3" stroke-linejoin="round">' +
    '<path fill="#262232" d="M45 91 Q39 24 100 27 Q161 24 155 91 L' +
    (hair ? '171 211 Q100 182 29 211' : '152 125 Q100 145 48 125') +
    'Z"/>' +
    '<g fill="' +
    shoes +
    '"><path d="M64 237V262Q36 273 49 278H94V237Z M136 237V262Q164 273 151 278H106V237Z"/></g>' +
    '<path fill="#343b53" d="M67 163H133L151 251Q100 267 49 251Z"/><path fill="' +
    robe +
    '" d="M71 123L37 144L17 210L51 222L63 191L53 231Q100 241 147 231L137 191L149 222L183 210L163 144L129 123Z"/>' +
    '<path fill="ivory" d="M68 126L107 175L135 129L126 123L106 151L79 122Z"/><path fill="#dfb363" d="M60 176H140V190H60Z"/><circle fill="#9a492a" cx="100" cy="183" r="9"/>' +
    '<ellipse fill="#ffdbb3" cx="100" cy="86" rx="52" ry="48"/><path fill="#252434" d="M46 91Q36 27 99 27Q161 27 154 91Q126 78 111 54Q90 80 46 91Z"/>' +
    '<path d="M75 91v9M125 91v9M94 113q6 5 12 0" stroke-linecap="round" fill="none"/>' +
    (hat
      ? '<path fill="#a44733" d="M56 48L65 17L100 6L135 17L144 48Z"/>'
      : '<path fill="#244958" d="M63 48V19Q100 2 137 19V48L179 38V51H21V38Z"/>') +
    '<circle fill="#ffd680" cx="100" cy="36" r="9"/></g></svg>'
  )
}
function dress45(v, look, height = 260) {
  return ShituLook.markup(v, { preview: look || [0, 0, 0, 0], height })
}
function export40(look, v) {
  return ShituLook.save(v, look)
}
function intro40(g, j = 0) {
  const lines = g
    ? [
        '我是王城的商人。请选一匹织锦，试签一笔订单。',
        '底价 100 通宝，成交费 3%，本单收入 97 通宝。',
        '演示订单已结算，不扣钱。去市集看看吧。',
      ]
    : [
        '欢迎来到京城！先把史实卡放进对应的时间格。',
        '点亮的卡片已选中，找到它对应的时间。',
        '学会了！现在去第一关，答错可以原地订正。',
      ]
  const skip = B('跳过', 'leave40(' + g + ')')
  const next = B(
    g ? ['选择织锦', '确认演示订单', '进入王城'][j] : ['商鞅变法', '公元前 356 年', '进入第一关'][j],
    j < 2 ? 'intro40(' + g + ',' + (j + 1) + ')' : 'leave40(' + g + ',true)',
    'primary',
  )
  full(
    '<section class="novel" style="--y:' +
      g * 100 +
      '%"><div class="cast ' +
      (j % 2 ? 'mute' : '') +
      '">' +
      portrait(0, 1, 0) +
      '</div><div class="cast second ' +
      (j % 2 ? '' : 'mute') +
      '">' +
      portrait(1, 1, 1) +
      '</div><div class="step">双城初见　' +
      (j + 1) +
      ' / 3</div><section class="say"><b>' +
      (g ? '王城 · 交易演示' : '京城 · 时序演示') +
      '</b><p>' +
      lines[j] +
      '</p>' +
      row(
        skip +
          (!g && j === 1 ? B('公元 1069 年', 'toast("这是王安石变法的年份，再试一次。")') : '') +
          next,
      ) +
      '</section></section>',
  )
}
function leave40(g, play = false) {
  try{localStorage.setItem(tourKey35(g) + '.r3', '1');rememberTour35(g)}catch{}
  if (play && !g) startLevel(0)
  else city(g)
}
function hint40() {
  const u = puzzleState
  if (!u || !session || run.i !== 0 || p.best[0]?.stars) return
  u.root.querySelectorAll('.focus40').forEach((el) => el.classList.remove('focus40'))
  if (u.done.length > 0 && u.misses === 0) return
  const targets = u.held >= 0 ? u.slots.filter((x) => !x.disabled) : u.tiles.filter((x) => !x.disabled)
  targets.forEach((el) => el.classList.add('focus40'))
}
async function claim40() {
  try {
    await api('crown')
    recap.crown = false
    results()
    toast('初学冠已戴上，去展馆的衣冠工坊查看。')
  } catch (e) {
    toast(e.message)
  }
}
