globalThis.Heritage = (() => {
  const sites = [
    [
      '殷墟',
      '甲骨刻辞',
      '晚商 · 河南安阳',
      '刻辞常记录干支、占卜者、所问事项。出土层位与文字可相互印证。',
      '甲骨卜辞可以直接证明哪一项？',
      ['商王室有占卜和记录活动', '全国推广小篆', '所有平民都识字'],
      0,
      '卜辞只反映特定群体和场景。小篆规范化在秦统一后。',
      '联合国教科文组织《殷墟》遗产档案 1114',
    ],
    [
      '庞贝',
      '炭化面包',
      '公元 79 年 · 意大利',
      '维苏威火山喷发封存了城市，面包作坊留下磨、炉和食物遗存。',
      '用这些遗迹研究什么最直接？',
      ['帝国全部税率', '罗马城市的生产与生活', '罗马元老院选举'],
      1,
      '作坊反映生产方式与日常消费。研究制度仍需法令等材料。',
      '庞贝考古公园 · Modestus 面包坊',
    ],
    [
      '秦陵',
      '陶俑甲片',
      '秦代 · 陕西临潼',
      '陶俑分坑排布，形制、兵器和制作痕迹提供了组织与工艺线索。',
      '判断兵马俑制作分工宜优先比较什么？',
      ['近代小说', '现代复制品', '出土俑的工匠刻记与制作痕迹'],
      2,
      '同一遗址的实物题记更接近生产过程。外观相似不能单独证明分工。',
      '联合国教科文组织《秦始皇陵》遗产档案 441',
    ],
    [
      '马王堆',
      '帛书残卷',
      '西汉 · 湖南长沙',
      '三号墓出土帛书涵盖医学、天文等内容，墓葬年代能限定抄写下限。',
      '何种结论最有依据？',
      ['西汉已用帛抄写典籍', '西汉已有活字印刷', '帛是唯一书写材料'],
      0,
      '抄本不能推出印刷，更不能排除简牍等其他载体。',
      '湖南博物院 · 长沙马王堆汉墓陈列',
    ],
    [
      '敦煌',
      '经卷题记',
      '唐代 · 甘肃敦煌',
      '藏经洞所出《金刚经》卷末有咸通九年题记，卷首保留版画。',
      '这件 868 年的印本可以说明什么？',
      ['纸张首次出现', '雕版印刷已经应用', '清代考据学兴盛'],
      1,
      '有明确纪年的雕版印本能证明当时的应用，不能证明技术始创时间。',
      '英国图书馆 Or.8210/P.2',
    ],
    [
      '古埃及',
      '罗塞塔石碑模型',
      '公元前 196 年 · 埃及',
      '同一道敕令分别用圣书体、世俗体和古希腊文刻写。',
      '它为何能帮助释读古埃及文字？',
      ['三种文字字形相同', '石碑完整记录全部词汇', '可参照已知语言比较对应文本'],
      2,
      '对读人名和语句有助于释读。三种书写系统的字符并不相同。',
      '大英博物馆 EA24',
    ],
    [
      '两河流域',
      '楔形文字法典',
      '约公元前 18 世纪 · 古巴比伦',
      '在苏萨发现的汉谟拉比法典碑以楔形文字刻写，条文区分社会身份。',
      '对古巴比伦司法实践最严谨的判断是？',
      ['条文反映规范，还要结合判例', '所有人实际完全平等', '碑在苏萨发现所以属于波斯法典'],
      0,
      '出土地与产生地可能不同，成文规范也不等于执行实况。',
      '卢浮宫 Sb 8',
    ],
  ]
  const rooms = ['主厅', '中国馆', '世界馆', '特展馆', '修复室', '藏库']
  const labels = [
    ['中国馆', '世界馆', '特展馆'],
    ['青铜与礼制', '陶瓷与贸易', '书画与思想'],
    ['古代文明', '文艺复兴', '工业革命'],
    ['本馆陈列', '班级联展', '访客簿'],
    ['遗址勘察', '修复台', '错题回访'],
    ['入藏清册', '旧藏图录', '养护安保'],
  ]
  const notes = [
    ['商周的青铜礼器常见于墓葬和祭祀遗存，铭文、器物组合与出土位置共同提供证据。', '西周分封与宗法', 0],
    ['外销瓷上的纹样与沉船货物清单可作比较。同类器物在多地出土也可能经过转口。', '海上丝绸之路', 4],
    [
      '帛书、画卷既有文本价值，也记录书写材料和图像表达。先区分创作时代与所画时代。',
      '文化传承与载体',
      3,
    ],
    ['石碑的文字和纪年有助于还原权力关系，王室颂词也有明确立场。', '早期国家与文字', 5],
    [
      '文艺复兴的人文主义可通过古典题材、人物比例和委托人记录考察，宗教题材并未消失。',
      '欧洲思想解放',
      1,
    ],
    [
      '机器图纸记录结构，工厂账簿与工人回忆分别反映成本及劳动条件。三者可以互证。',
      '工业革命及社会变化',
      2,
    ],
  ]
  const init = (x) => {
    x.permits ??= 0
    x.curio ??= []
    x.frames ??= [null, null, null]
    x.revisit ??= []
    x.viewLog ??= []
  }
  const profile = (x) => ({ exhibit: x.frames, visits9: x.viewLog.length })
  const study = ({ x }) => {
    x.permits = Math.min(20, (x.permits || 0) + 1)
  }
  const actions = [
    'dig',
    'fragment',
    'assemble',
    'identify',
    'restore9',
    'mount9',
    'income9',
    'visit9',
    'review9',
  ]
  function run({ x, d, a, pay, require, target, u }) {
    const site = d.i,
      job = x.expedition
    if (a === 'income9') {
      require(x.frames.some((k) => k != null) && x.openDay !== x.day, '今日已结算或尚未布展')
      x.openDay = x.day
      const v = x.frames.filter((k) => k != null).length * (x.maintain ? 3 : 2)
      pay(v, '策展收入')
      return '参观收入 +' + v + ' 通宝'
    }
    if (a === 'visit9') {
      require(target && target.frames?.some((k) => k != null), '暂未布展')
      require(!target.viewLog.some((r) => r.n === u?.n && r.day === x.day), '今天已参观')
      target.viewLog.unshift({ n: u?.n || 1, day: x.day })
      target.viewLog = target.viewLog.slice(0, 60)
      return '已记入访客簿'
    }
    require(Number.isInteger(site) && !!sites[site])
    const [place, name, , , ask, options, correct, why] = sites[site]
    if (a === 'mount9') {
      require(x.curio.includes(site) && [0, 1, 2].includes(d.slot), '尚未入藏')
      x.frames = x.frames.map((k) => (k === site ? null : k))
      x.frames[d.slot] = site
      return name + ' 已布展'
    }
    if (a === 'review9') {
      require(x.revisit.includes(site))
      if (d.choice === correct) x.revisit = x.revisit.filter((i) => i !== site)
      return (d.choice === correct ? '订正成功。' : '请再读材料。') + why
    }
    if (a === 'dig') {
      require(!job && x.permits > 0 && !x.curio.includes(site), '需许可、空闲修复台和未入藏的路线')
      x.permits--
      x.expedition = { i: site, pieces: [], mosaic: [] }
      return '进入 ' + place + ' · 采集三个探方'
    }
    require(job && job.i === site, '勘察记录已变更')
    if (a === 'fragment') {
      require([0, 1, 2].includes(d.j) && !job.pieces.includes(d.j), '已经采集')
      job.pieces.push(d.j)
      return '记录探方 ' + (d.j + 1) + ' · 取片成功'
    }
    if (a === 'assemble') {
      require(
        job.pieces.length === 3 &&
          job.mosaic.length < 3 &&
          [0, 1, 2].includes(d.j) &&
          !job.mosaic.includes(d.j),
      )
      if (d.j !== (site + job.mosaic.length) % 3) {
        job.mosaic = []
        return '断口不合，按编号顺序重新拼合'
      }
      job.mosaic.push(d.j)
      return '拼合 ' + job.mosaic.length + ' / 3'
    }
    require(job.mosaic.length === 3)
    if (a === 'identify') {
      require(!job.identified && [0, 1, 2].includes(d.choice))
      if (d.choice !== correct) {
        if (!x.revisit.includes(site)) x.revisit.push(site)
        return '证据不足。' + why
      }
      job.identified = true
      return '鉴定通过。' + why
    }
    require(job.identified && !x.curio.includes(site), '需先鉴定')
    if (x.bag.修复砂 > 0) x.bag.修复砂--
    else pay(-4, '藏品修复')
    x.curio.push(site)
    delete x.expedition
    return name + ' 已修复入藏'
  }
  let room = 0,
    spot = 0,
    chosen = 0,
    zoom = false
  function page({ btn, m, set, action, go, student, esc }) {
    const x = m.ex,
      j = x.expedition,
      open =
        (i, k = 0) =>
        () => {
          room = i
          spot = k
          zoom = false
        }
    const route = (i) => {
      chosen = i
      open(4, 0)()
    }
    const sample = (i, k = 3) =>
      '<div role="img" aria-label="' +
      sites[i][1] +
      '教学示意" class="shardB" style="background-position:' +
      (i % 3) * 50 +
      '% ' +
      Math.floor(i / 3) * 50 +
      '%;clip-path:inset(0 ' +
      ((3 - k) * 100) / 3 +
      '% 0 0)"></div>'
    const tour = (i) =>
      sample(i, j && j.i === i ? j.mosaic.length : 3) +
      '<h2>' +
      sites[i][1] +
      '</h2><small>' +
      sites[i][2] +
      '　/　教学复原，图中文字仅示意</small><p>' +
      sites[i][3] +
      '</p><small>参考线索 · ' +
      sites[i][7] +
      '</small>'
    const ask = (i, a) =>
      '<p>原创史料题 · ' +
      sites[i][4] +
      '</p>' +
      sites[i][5].map((s, choice) => btn(s, action(a, { i, choice }))).join('')
    let detail = ''
    if (room === 0)
      detail =
        '<h2>双城博物馆</h2>点选展台进入分馆。每轮有效研习获得一张许可，最多持有 20 张。<p>从遗址取片，拼合后用史料鉴定。修复入藏的复原件可在特展馆与同窗联展。</p>' +
        btn('领取探方 · 修复室', open(4)) +
        btn('旧藏图录', set(9))
    if ([1, 2].includes(room)) {
      const n = 3 * (room - 1) + spot,
        o = notes[n]
      detail =
        '<h2>' +
        labels[room][spot] +
        '</h2><small>考点 · ' +
        o[1] +
        '</small><p>' +
        o[0] +
        '</p>' +
        btn(zoom ? '还原展厅' : '放大局部', () => {
          zoom = !zoom
        }) +
        btn(
          '关联练习',
          go(() => startLevel([0, 5, 20, 10, 12, 14][n])),
        ) +
        btn('史料对读 · ' + sites[o[2]][0], () => route(o[2]))
    }
    if (room === 3) {
      detail =
        spot === 0
          ? '<h2>本馆陈列</h2>' +
            x.frames
              .map(
                (k, i) =>
                  '<p>第 ' + (i + 1) + ' 柜　' + (k == null ? '空位' : sample(k) + sites[k][1]) + '</p>',
              )
              .join('') +
            btn('前往布展', open(5)) +
            btn(
              '结算今日参观',
              action('income9'),
              x.openDay === x.day || !x.frames.some((k) => k != null),
            ) +
            '<p>每柜每日 2 通宝，周养护后为 3。</p>'
          : spot === 1
            ? m.citizens
                .filter((v) => v.n !== student && v.exhibit?.some((k) => k != null))
                .map(
                  (v) =>
                    '<p>' +
                    esc(v.name) +
                    ' · ' +
                    v.exhibit.map((k) => (k == null ? '空' : sample(k) + sites[k][1])).join(' / ') +
                    '</p>' +
                    btn('参观 №' + v.n, action('visit9', { to: v.n })),
                )
                .join('') || '尚无同窗布展'
            : '<h2>访客簿</h2>' +
              (x.viewLog.map((v) => '<p>' + esc(v.day) + ' · №' + v.n + '</p>').join('') ||
                '期待首位访客')
    }
    if (room === 4) {
      if (spot === 2)
        detail = x.revisit.map((i) => tour(i) + ask(i, 'review9')).join('') || '本馆无待订正史料题。'
      else if (j) {
        let i = j.i
        detail =
          '<div class="assemblyB">' +
          (j.mosaic.length ? '' : '<small>待拼合</small>') +
          tour(i) +
          '</div>' +
          (j.pieces.length < 3
            ? '<p>勘察地层 · 依次取片</p>' +
              [0, 1, 2]
                .map((k) =>
                  btn('探方 ' + '甲乙丙'[k], action('fragment', { i, j: k }), j.pieces.includes(k)),
                )
                .join('')
            : j.mosaic.length < 3
              ? '<p>按 Ⅰ → Ⅱ → Ⅲ 拼合断口 · ' +
                j.mosaic.length +
                ' / 3</p>' +
                [2, 0, 1]
                  .map((k) =>
                    btn(
                      '残片 ' + 'ⅠⅡⅢ'[(k - (i % 3) + 3) % 3],
                      action('assemble', { i, j: k }),
                      j.mosaic.includes(k),
                    ),
                  )
                  .join('')
              : !j.identified
                ? ask(i, 'identify')
                : btn(
                    '修复入藏 · ' + (x.bag.修复砂 ? '修复砂 ×1' : '4 通宝'),
                    action('restore9', { i }),
                  ))
      } else
        detail =
          sites
            .map((s, i) =>
              btn(
                s[0] + (x.curio.includes(i) ? ' ◆' : ''),
                () => {
                  chosen = i
                },
                i === chosen,
              ),
            )
            .join('') +
          tour(chosen) +
          btn('勘察 · 许可 ×1', action('dig', { i: chosen }), !x.permits || x.curio.includes(chosen)) +
          btn('入藏清册', open(5))
    }
    if (room === 5)
      detail =
        spot === 0
          ? x.curio
              .map(
                (i) =>
                  tour(i) +
                  [0, 1, 2]
                    .map((slot) =>
                      btn(
                        '陈列至 ' + (slot + 1) + ' 柜',
                        action('mount9', { i, slot }),
                        x.frames[slot] === i,
                      ),
                    )
                    .join(''),
              )
              .join('') || btn('尚无复原件 · 前往勘察', open(4))
          : spot === 1
            ? '旧藏品按关卡解锁。纪念物为虚拟展品，史料线索供学习参考。' + btn('24 件旧藏', set(9))
            : '夜巡需双方自愿，旧藏限时借展一小时，周安保可阻止新的借展。' +
              btn('养护与安保', set(9)) +
              btn('经营', set(17))
    const pos = (room % 2) * 100 + '% ' + Math.floor(room / 2) * 50 + '%'
    return (
      '<div class="foyer9">' +
      rooms.map((s, i) => btn(s, open(i), i === room)).join('') +
      '<div class="floor9"><div class="scene9"><div style="background-position:' +
      pos +
      ';transform-origin:' +
      [20, 50, 80][spot] +
      '% 55%;transform:scale(' +
      (zoom ? 2 : 1) +
      ')"></div>' +
      labels[room]
        .map((s, k) =>
          btn(
            s,
            room === 0
              ? open(k + 1)
              : () => {
                  spot = k
                },
            room > 0 && k === spot,
          ),
        )
        .join('') +
      '</div><div class="caption9"><small>二维展厅　/　许可 ' +
      x.permits +
      '　·　复原 ' +
      x.curio.length +
      ' / 7</small>' +
      detail +
      '<hr>' +
      btn('返回主厅', open(0)) +
      btn('特展馆', open(3)) +
      '</div></div></div>'
    )
  }
  Voyage.register({ tab: 24, title: '博物馆', actions, init, profile, study, run, page })
  return { sites, rooms }
})()
