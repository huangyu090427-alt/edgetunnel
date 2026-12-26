import data from '../bank35.json' with { type: 'json' }
const { levels, bank } = data
const groups = ['中国史', '世界史', '专题史'],
  degrees = [
    ['童生', '秀才', '贡生', '举人', '贡士', '进士', '殿试及第'],
    ['平民', '学徒', '学士', '硕士', '博士', '皇家学者', '皇家科学院院士'],
  ],
  titles = [
    [
      '未入仕',
      ...['九', '八', '七', '六', '五', '四', '三', '二', '一'].flatMap((n) => [
        '从' + n + '品',
        '正' + n + '品',
      ]),
    ],
    ['平民', '绅士', '骑士', '从男爵', '男爵', '子爵', '伯爵', '侯爵', '公爵'],
  ],
  cost = [0, 20, 40, 65, 90, 115, 140],
  need = [0, 30, 90, 170, 300, 480, 720],
  coin = ['通宝', '通宝'],
  gear = [
    ['官袍', '官帽', '官印', '委任状'],
    ['礼服', '冠冕', '纹章', '敕封书'],
  ],
  stages = [1, 2, 4, 7, 10, 14, 21, 30]
function stamp(t = Date.now()) {
  return new Date(t + 28800000).toISOString().slice(0, 16)
}
function day(t) {
  return stamp(t).slice(0, 10)
}
function openNow(conf) {
  let s = stamp().slice(-5)
  return (
    !conf.limit ||
    (conf.start <= conf.end ? s >= conf.start && s < conf.end : s >= conf.start || s < conf.end)
  )
}
function mix(a) {
  a = a.slice()
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
function check(ok, m = '操作无效') {
  if (!ok) throw Error(m)
}
// Built variants enable an extra slot only when that edition includes all four portraits.
const wardrobeLooks = 5
function upgradePlayer(p) {
  if (!p.rated) p.rated = { total: 0, right: 0, legacy: p.count || 0 }
  if (p.points === undefined) p.points = 0
  for (const s of p.side) while (s.hues.length < wardrobeLooks) s.hues.push(0)
  return p
}
function dayBest(p, i, d = day()) {
  const recorded = p.levelDaily && p.levelDaily.date === d && p.levelDaily.best[i]
  if (recorded) return recorded
  const b = p.best[i]
  return b && b.when === d && b.score === 100 ? b : undefined
}
function side() {
  return {
    star: 0,
    xp: 0,
    cash: 100,
    degree: 0,
    title: 0,
    hues: Array.from({ length: wardrobeLooks }, (_, i) => (i ? 0 : 1)),
    owned: false,
    dress: 0,
    seal: 0,
    parts: [0, 0, 0, 0],
    pay: '',
    clean: 88,
    clue: 0,
    turn: 0,
    log: [],
    rep: 0,
    party: '',
    pledge: '',
    emblem: 0,
    seat: 0,
  }
}
function fresh(name = '云舟') {
  return {
    v: 2,
    rated: { total: 0, right: 0, legacy: 0 },
    points: 0,
    registered: false,
    intro: false,
    estate: newLand(),
    name,
    sex: 0,
    side: [side(), side()],
    best: {},
    wrong: {},
    days: {},
    count: 0,
    right: 0,
    max: 0,
    latest: 0,
    log: [],
    lastDay: '',
    wins: 0,
    win: 0,
    streak: 0,
  }
}
function unlocked(p, i) {
  let g = levels[i].g,
    prev = levels
      .map((l, j) => (l.g === g ? j : -1))
      .filter((j) => j < i && j >= 0)
      .pop()
  return prev == null || !!(p.best[prev] || {}).stars
}
function card(key, mode = 0) {
  let [k, n, j] = key.split(':').map(Number)
  if (k === 4) return proofCard(n)
  if (k === 1) {
    let b = bank[n]
    check(b, '试题已移除')
    return {
      key,
      g: b.g,
      tag: b.tag,
      ask: b.q,
      ans: b.a[0],
      opts: mix(b.a),
      note: b.note,
      source: b.source + (b.ref || '') + (b.number ? ' · 原题号 ' + b.number : ''),
      gd: b.gd,
    }
  }
  let l = levels[n],
    r = l.rows[j]
  if (k === 2 || k === 3) mode = 1
  let ans = r[mode]
  return {
    key,
    g: l.g,
    ask: k === 2 ? r[2] + ' 对应哪一史实？' : mode ? r[0] + '发生了什么？' : r[1] + '，时间是？',
    ans,
    opts: mix([
      ans,
      ...mix([...new Set(l.rows.map((v) => v[mode]))].filter((x) => x !== ans)).slice(0, 3),
    ]),
    note: r[2],
    source: l.title,
    row: j,
    mode,
  }
}
// Resolve stable IDs without drawing/shuffling a card; stale entries stay in the save.
function wrongGroup(key) {
  const parts = key.split(':')
  if (!parts.every((x) => /^(0|[1-9]\d*)$/.test(x))) return
  const [type, i, j] = parts.map(Number)
  if (parts.length === 2) {
    if (type === 1) return bank[i]?.g
    if (type === 4 && errata[i]) return 2
  }
  if (parts.length === 3 && [0, 2, 3].includes(type) && levels[i]?.rows[j]) return levels[i].g
}
function weak(p, g, dueAt) {
  return Object.keys(p.wrong)
    .filter((k) => {
      const group = wrongGroup(k),
        due = p.wrong[k]?.due
      return (
        Number.isInteger(group) &&
        Number.isFinite(due) &&
        (g == null || group === g) &&
        (dueAt == null || due <= dueAt)
      )
    })
    .sort((a, b) => p.wrong[a].due - p.wrong[b].due)
}
function pool(g) {
  return bank.map((b, n) => (g === 3 || b.g === g ? '1:' + n : null)).filter(Boolean)
}
function makeRun(p, req) {
  let { type, i = 0, g = 0, mode = 2, n = 8, source = '' } = req,
    items = [],
    fee = 0,
    name = '',
    keys = [],
    target = 0
  check([0, 1, 2, 3].includes(g) && Number.isInteger(i) && [0, 1, 2].includes(mode))
  if (type === 'level') {
    check(levels[i] && (unlocked(p, i) || req.assigned === i), '请先完成上一关')
    let l = levels[i]
    g = l.g
    name = l.title
    let order = mix(l.rows.map((r, j) => j))
      .slice(0, Math.min(6, l.rows.length))
      .sort((a, b) => a - b)
    items = order.map((j) => card((mode === 2 ? '2:' : mode === 1 ? '3:' : '0:') + i + ':' + j, mode))
    let answers = mix(items.map((b) => b.ans))
    items.forEach((b) => (b.opts = answers))
  } else if (type === 'proof') {
    name = '朱笔校勘'
    g = 2
    items = mix(Array.from({ length: 7 }, (_, j) => proofCard(j * 2 + Math.floor(Math.random() * 2))))
  } else if (type === 'gd') {
    name = '广东 2026 A · 选择题'
    g = 3
    items = bank.flatMap((b, j) => (b.gd ? [{ ...card('1:' + j), opts: b.order.slice() }] : []))
  } else if (type === 'mock') {
    name = '广东卷式 · 选择题'
    g = 3
    keys = mockSet()
  } else if (type === 'star') {
    check(
      g < 2 && p.side[g].degree === 6 && p.side[g].title === titles[g].length - 1,
      '需最高学衔与官爵',
    )
    name = '摘星试'
    target = p.side[g].star + 1
    keys = mix(pool(g)).slice(0, target % 10 ? 6 : 10)
  } else if (type === 'review') {
    const due = req.due === true
    keys = weak(p, due && g !== 3 ? g : undefined, due ? Date.now() : undefined).slice(0, 10)
    if (due) check(keys.length, '当前范围暂没有到期错题')
    name = due && g < 3 ? groups[g] + ' · 到期回访' : '错题回访'
    g = 3
  } else if (type === 'exam' || type === 'select') {
    check(g < 2)
    let s = p.side[g]
    target = s.degree + 1
    if (type === 'exam') {
      check(target < 7 && s.xp >= need[target], '尚未达到学识门槛')
      fee = cost[target]
      name = degrees[g][target] + ' · 晋级考试'
    } else {
      check(s.title > 0 && s.title < titles[g].length - 1, '请先任职，或已达最高级')
      check(!s.parts[3], '已取得文书')
      fee = 20
      name = g ? '授勋考核' : '吏部遴选'
    }
    check(s.cash >= fee, '盘缠不足')
    prize(p, g, -fee, '考试报名')
    keys = [...new Set([...mix(weak(p, g)).slice(0, 2), ...mix(pool(g)), ...mix(pool(2))])].slice(
      0,
      type === 'exam' ? 8 : 5,
    )
  } else if (type === 'paper' && req.topic != null) {
    const t = req.topic
    check(Number.isInteger(t) && topicSets[t], '研习范围不存在')
    const [label, a, b, scope] = topicSets[t]
    g = scope
    name = label + ' · 史料研判'
    keys = unseenFirst(
      p,
      Array.from({ length: b - a }, (_, j) => '1:' + (a + j)),
    ).slice(0, Math.min(6, b - a))
  } else if (type === 'paper' || type === 'duel') {
    check([4, 6, 8, 10, 12, 16, 20].includes(n))
    keys = (type === 'duel' ? mix : (arr) => unseenFirst(p, arr))(
      pool(g).filter(
        (k) =>
          !source ||
          (source === '广东 2026 A'
            ? !!card(k).gd
            : source === '全国卷新编'
              ? bank[+k.slice(2)].origin != null
              : source === '历年全国卷'
                ? !!bank[+k.slice(2)].year
                : bank[+k.slice(2)].source === source),
      ),
    ).slice(0, type === 'duel' ? 6 : n)
    name =
      type === 'duel'
        ? '同卷论道'
        : source === '全国卷新编'
          ? '新编精练'
          : source === '历年全国卷'
            ? '全国卷精练'
            : source || '综合练习'
  } else throw Error('未知题型')
  if (!items.length) items = keys.map((k) => card(k))
  check(items.length, '当前范围没有可用题目')
  return prepareCredit(p, {
    type,
    g,
    i,
    items,
    fee,
    name,
    target,
    at: Date.now(),
    blind: ['gd', 'mock', 'duel', 'star', 'exam', 'select'].includes(type),
  })
}
function better(a, b) {
  return !b || a.score > b.score || (a.score === b.score && a.time < b.time)
}
function prize(p, g, amount, why) {
  let s = p.side[g]
  s.cash += amount
  p.side[1 - g].cash = s.cash
  p.log.unshift([stamp().replace('T', ' ').slice(5), why, g, amount])
  p.log.length = Math.min(40, p.log.length)
}
function finish(p, r, answers, order) {
  const { type, items, g, i, name } = r,
    N = items.length
  check(
    Array.isArray(answers) &&
      answers.length === N &&
      answers.every((a, j) => Number.isInteger(a) && a >= 0 && a < items[j].opts.length),
  )
  if (type !== 'level') order = undefined
  if (order !== undefined)
    check(
      Array.isArray(order) &&
        order.length === N &&
        new Set(order).size === N &&
        order.every((j) => Number.isInteger(j) && j >= 0 && j < N),
      '首答顺序不完整',
    )
  // Never trust a rate, clock, or exclusion supplied by the playing device.
  const plan = planCredit(p, r),
    factor = plan.factor
  const raw = streakInfo(items, answers, order, true)
  items.forEach((b, j) => (b.excluded = plan.flags[j].reason))
  const chain = streakInfo(items, answers, order)
  let right = 0,
    max = chain.peak,
    now = Date.now(),
    time = Math.max(1, Math.ceil((now - r.at) / 1000)),
    d = plan.d,
    s = p.side[g],
    credit = [0, 0],
    money = [0, 0],
    report = []
  const history = p.days[d] || (p.days[d] = {})
  if (factor) history[plan.counter] = (history[plan.counter] || 0) + 1
  let rated = 0,
    reviews = 0
  items.forEach((b, j) => {
    let { key: k, ans } = b,
      a = b.opts[answers[j]],
      ok = ans === a,
      w = p.wrong[k]
    if (k.startsWith('1:') && +k.slice(2) < 400) {
      if (!p.seen34) p.seen34 = {}
      p.seen34[k] = 1
    }
    const { due, slot, reason } = plan.flags[j],
      valid = !reason
    let gain = 0
    if (valid) {
      history[slot] = 1
      if (!due) {
        rated++
        p.rated.total++
        if (ok) p.rated.right++
      } else reviews++
      if (ok) gain = due ? 6 : 4
    }
    if (ok) {
      right++
      if (due) {
        w.step++
        if (w.step >= 4) delete p.wrong[k]
        else w.due = now + stages[w.step - 1] * 86400000
      }
    } else if (!w || due) {
      p.wrong[k] = { step: 0, due: now + 60000, times: ((w || {}).times || 0) + 1 }
    }
    report.push({ ok, a, advanced: due && ok, ...b })
    if (b.g === 2) {
      credit[0] += gain / 2
      credit[1] += gain / 2
    } else credit[b.g] += gain
  })
  let pass =
      right >=
      Math.ceil(
        N *
          (type === 'star'
            ? r.target % 10
              ? 0.8
              : 1
            : type === 'exam' && r.target >= 4
              ? 0.85
              : type === 'level'
                ? 0.65
                : 0.75),
      ),
    score = Math.round((right / N) * 100),
    stars = pass ? (score === 100 ? 3 : score >= 80 ? 2 : 1) : 0,
    first = false,
    extra = ''
  if (type === 'level') {
    let result = { score, stars, time, when: d }
    first = !!stars && !(p.best[i] || {}).stars
    if (score === 100 && better(result, dayBest(p, i, d))) {
      if (!p.levelDaily || p.levelDaily.date !== d) p.levelDaily = { date: d, best: {} }
      p.levelDaily.best[i] = result
    }
    if (better(result, p.best[i])) p.best[i] = result
    p.latest = i
    if (first) {
      if (g === 2) {
        credit[0] += 10
        credit[1] += 10
      } else credit[g] += 20
    }
  }
  if (pass && type === 'exam') {
    s.degree = r.target
    extra = '获得「' + degrees[g][s.degree] + '」'
    if (!g && s.title) s.title = Math.max(s.title, [0, 0, 0, 1, 2, 4, 8][s.degree])
    prize(p, g, r.fee + 25, '登科赏金')
  }
  if (pass && type === 'select') {
    s.parts[3] = 1
    extra = '取得' + gear[g][3]
  }
  for (let j = 0; j < 2; j++) {
    let h = p.side[j],
      val = Math.floor(credit[j] * factor)
    let reward = val ? Math.ceil(val * (h.dress ? 1.08 : 1)) : 0
    credit[j] = val
    money[j] = reward
    h.xp += val
    if (reward) prize(p, j, reward, name)
    if ((g === j || g === 2) && pass && type === 'level' && factor) h.parts[0] = 1
    if ((g === j || g === 2) && right === N && type === 'level' && factor) h.parts[1] = 1
    if (
      (g === j || g === 3) &&
      pass &&
      ['exam', 'paper', 'mock', 'gd'].includes(type) &&
      factor &&
      N >= 4
    )
      h.parts[2] = 1
    if (val && pass) h.rep = Math.min(500, h.rep + 5)
  }
  if (pass && type === 'star') {
    s.star++
    extra = '摘星成功 · ' + s.star + ' 星'
  }
  if (type === 'level' && pass && !p.estate.relic.includes(i)) {
    p.estate.relic.push(i)
    extra += '　新藏品 · ' + artifact(i)
  }
  if (pass && factor && type !== 'duel' && credit[0] + credit[1] > 0) {
    let mentor = grow(p, type, report.filter((b) => b.ok && !b.excluded).length)
    extra += '　园圃进度 +1' + (mentor ? '　' + mentor + ' 通宝' : '')
  }
  p.estate.fixed += report.filter((b) => b.advanced && !b.excluded).length
  p.estate.history.unshift([d, name, right, N, time])
  p.estate.history.length = Math.min(30, p.estate.history.length)
  p.count += N
  p.right += right
  p.max = Math.max(p.max, max)
  p.lastDay = d
  Object.keys(p.days)
    .sort()
    .slice(0, -8)
    .forEach((k) => delete p.days[k])
  const earned = Math.floor(chain.points * factor)
  p.points = (p.points || 0) + earned
  return {
    raw,
    chain,
    rated,
    reviews,
    used: plan.used,
    earned,
    right,
    score,
    time,
    pass,
    stars,
    first,
    extra,
    credit,
    money,
    report,
    max,
    N,
    factor,
  }
}
function apply(p, op, v = {}) {
  let g = v.g == null ? 0 : v.g
  check(g === 0 || g === 1)
  let s = p.side[g],
    c = v.c,
    d = day()
  function spend(x, why) {
    check(s.cash >= x, coin[g] + '不足')
    prize(p, g, -x, why)
  }
  if (op === 'profile') {
    check(typeof v.name === 'string' && v.name.trim().length > 0 && [0, 1].includes(v.sex), '请填写昵称')
    p.name = v.name.trim()
    p.sex = v.sex
  } else if (op === 'intro') {
    p.intro = true
  } else if (op === 'estate') {
    estateAct(p, v, spend)
  } else if (op === 'dress') {
    check([0, 1].includes(v.sex))
    check(Number.isInteger(c) && c >= 0 && c < wardrobeLooks && [0, 1, 2, 3].includes(v.seal))
    if (c && !s.hues[c]) {
      spend(120, '衣装')
      s.hues[c] = 1
      s.owned = true
    }
    p.sex = v.sex
    s.dress = c
    s.seal = v.seal
  } else if (op === 'appoint') {
    check(!s.title && s.degree >= (g ? 1 : 3), '功名或学位不足')
    s.title = g ? 1 : [0, 0, 0, 1, 2, 4, 8][s.degree]
  } else if (op === 'promote') {
    check(s.title && s.title < titles[g].length - 1 && s.parts.every(Boolean), '尚未集齐凭证或已满级')
    s.parts.fill(0)
    s.title++
  } else if (op === 'salary') {
    check(s.title && s.pay !== d, '今日已领或尚未任职')
    s.pay = d
    prize(p, g, 5 + s.title * 2, '每日津贴')
  } else if (op === 'party') {
    check(g && s.degree >= 2, '学士起可组党')
    check(
      typeof v.name === 'string' &&
        v.name.trim() &&
        v.name.length <= 10 &&
        typeof v.pledge === 'string' &&
        v.pledge.length <= 60 &&
        [0, 1, 2, 3].includes(v.emblem),
    )
    s.party = v.name.trim()
    s.pledge = v.pledge
    s.emblem = v.emblem
  } else if (op === 'council') {
    check(s.rep >= 5, '完成一轮合格练习积累 5 点声望')
    s.rep -= 5
    let a = ''
    if (c === 0) {
      s.clean += 8
      a = '公开选拔，清廉度上升'
    } else if (c === 1) {
      s.clean -= 18
      s.clue++
      s.rep += 10
      a = g ? '秘密献金留下资金往来记录' : '私下请托留下荐书存根记录'
    } else if (c === 2) {
      if (s.clue >= 2) {
        s.clue -= 2
        s.clean += 22
        a = '两份证据互证，追缴违规所得并恢复监督'
      } else {
        a = '孤证不足，质询失利，额外损失至多 5 声望'
        s.rep = Math.max(0, s.rep - 5)
      }
    } else if (c === 3 && s.clean <= 40) {
      s.clue = 0
      s.clean -= 15
      a = g ? '阻挠审计引发议会信任危机' : '内阁罢免御史，监察中断'
    } else throw Error('当前不可用')
    if (s.clean < 20) {
      a += g ? '。不信任案通过，内阁辞职' : '。皇帝罢免内阁，重建都察院'
      s.clean = 70
      s.clue = 0
      s.rep = 0
    }
    s.clean = Math.min(100, s.clean)
    s.turn++
    s.log.unshift(a)
    s.log = s.log.slice(0, 6)
  } else throw Error('未知动作')
}
function settle(p, won) {
  if (won) {
    p.wins++
    p.win++
    p.streak = Math.max(p.win, p.streak)
  } else p.win = 0
}

const treasures =
  '兽面铜鼎,秦半两,青瓷莲花尊,唐三彩马,汝窑洗,青花海水瓶,轮船招商局股票,新青年创刊号,抗战木刻,粮票,楔形文字泥板,彩绘玻璃窗,航海星盘,权利法案印本,蒸汽机模型,和平鸽版画,纪念邮戳,集装箱模型,进士题名碑,银锭,四书集注,几何原本,双城年鉴,会议纪念章'.split(
    ',',
  )
function artifact(i) {
  return treasures[i] || '校藏卷 ' + (i + 1)
}
const crops = ['粟', '茶', '棉花', '葡萄', '玉米', '可可'],
  pets = ['狸花猫', '白兔', '锦鲤', '小马'],
  mentors = ['司马迁', '班昭', '希罗多德']
function newLand() {
  return {
    skin: 0,
    level: 1,
    effort: 0,
    plots: [null, null, null],
    harvest: 0,
    foods: 0,
    pet: 0,
    love: [0, 0, 0, 0],
    relic: [],
    fixed: 0,
    restored: [],
    display: -1,
    decor: [],
    mentor: 0,
    rapport: [0, 0, 0],
    gifts: 0,
    study: 0,
    coop: 0,
    liked: 0,
    tips: 0,
    history: [],
    claims: [],
    notes: {},
    articles: [],
    days: 0,
  }
}
function grow(p, type, right) {
  let l = p.estate
  if (l.today !== day()) {
    l.today = day()
    l.days++
  }
  l.effort++
  l.study += right
  l.rapport[l.mentor]++
  let extra = Math.min(3, Math.floor(l.rapport[l.mentor] / 5))
  for (let a of l.plots) if (a) a.step = Math.min(a.goal, a.step + 1)
  if (l.mentor === 0 && type === 'level') {
    prize(p, 0, 2 + extra, '司马迁 · 成卷')
    return '司马迁 +' + (2 + extra)
  }
  if (l.mentor === 1 && type === 'review') {
    prize(p, 0, 5 + extra, '班昭 · 校勘')
    return '班昭 +' + (5 + extra)
  }
  if (l.mentor === 2 && ['mock', 'paper'].includes(type)) {
    prize(p, 1, 3 + extra, '希罗多德 · 访学')
    return '希罗多德 +' + (3 + extra)
  }
}
function estateAct(p, v, spend) {
  let l = p.estate,
    { action: a, i, j } = v
  check(Number.isInteger(i) && i >= 0)
  let plot = l.plots[i]
  switch (a) {
    case 'skin':
      check(i <= 1)
      l.skin = i
      break
    case 'mentor':
      check(i <= 2)
      l.mentor = i
      break
    case 'upgrade':
      check(l.level < 7 && l.effort >= 3 * l.level, '合格练习轮次不足')
      spend(l.level * 50, '营建家园')
      l.level++
      break
    case 'plant':
      check(i < 3 && !plot && Number.isInteger(j) && crops[j])
      l.plots[i] = { kind: j, step: 0, goal: (j % 3) + 1 }
      break
    case 'reap':
      check(plot && plot.step >= plot.goal)
      l.plots[i] = null
      l.harvest++
      l.foods += plot.goal
      prize(p, 0, 4 * plot.goal, '收获 · ' + crops[plot.kind])
      break
    case 'pet':
      check(i < 4)
      l.pet = i
      break
    case 'feed':
      check(i === l.pet && l.foods > 0, '请先收获作物')
      l.foods--
      l.love[i]++
      break
    case 'restore':
      check(l.relic.includes(i) && !l.restored.includes(i))
      spend(18, '修复藏品')
      l.restored.push(i)
      l.display = i
      if (l.restored.length % 4 === 0) prize(p, 0, 40, '四件联展')
      break
    case 'display':
      check(l.restored.includes(i))
      l.display = i
      break
    case 'decor':
      check(i < 6 && i < l.level && !l.decor.includes(i))
      spend(25, '添置陈设')
      l.decor.push(i)
      break
    case 'claim':
      check(i < 128 && !l.claims.includes(i) && badges(p)[i].ok)
      l.claims.push(i)
      prize(p, 0, 6, '领取功业')
      break
    case 'write':
      check(
        i < 8 &&
          typeof v.text === 'string' &&
          v.text.length <= 1800 &&
          Number.isInteger(j) &&
          j >= 0 &&
          j < 16,
      )
      l.notes[i] = { text: v.text, marks: j }
      break
    case 'article':
      check(i < 40)
      if (!l.articles.includes(i)) l.articles.push(i)
      break
    default:
      throw Error('未知操作')
  }
}
function badges(p) {
  let l = p.estate,
    B = Object.values(p.best),
    A = p.side[0],
    W = p.side[1]
  let set = [
    ['下笔', p.count, 10],
    ['求真', p.right, 8],
    ['连捷', p.max, 2],
    ['学而时习', l.days, 1],
    ['破关', B.filter((b) => b.stars).length, 3],
    ['完璧', B.filter((b) => b.stars === 3).length, 3],
    ['修史', l.restored.length, 3],
    ['耕读', l.harvest, 2],
    ['相伴', l.love.reduce((a, b) => a + b), 2],
    ['校勘', l.fixed, 2],
    ['稷下', l.articles.length, 5],
    ['经世', A.xp, 100],
    ['博闻', W.xp, 100],
    ['入仕', A.title, 2],
    ['授勋', W.title, 1],
    ['博学', l.effort, 4],
  ]
  return set.flatMap(([label, n, k]) =>
    Array.from({ length: 8 }, (_, i) => ({
      label: label + ' · ' + (i + 1),
      n,
      goal: (i + 1) * k,
      ok: n >= (i + 1) * k,
    })),
  )
}
function achieved(p) {
  return badges(p).filter((x) => x.ok).length
}
function metrics(p) {
  let l = p.estate,
    x = p.side[0].xp,
    y = p.side[1].xp,
    z = Object.values(p.best).filter((b) => b.stars).length,
    acc = p.rated.total ? p.rated.right / p.rated.total : 0
  let score = rankParts(p).reduce((v, row) => v + row.earned, 0)
  return [
    score,
    x + y,
    x,
    y,
    p.count,
    Math.round(100 * acc),
    z,
    l.fixed,
    p.streak,
    p.wins,
    p.max,
    achieved(p),
    l.restored.length,
    l.days,
    l.coop,
    l.tips,
  ]
}
function mockSet() {
  let take = (a, n) =>
    mix(a)
      .slice(0, n)
      .sort((a, b) => a - b)
  let indices = Array.from({ length: bank.length - 36 }, (_, i) => 36 + i).filter(
    (i) => bank[i].source === '史料研判',
  )
  let sets = [0, 1, 2].map((g) => indices.filter((i) => bank[i].g === g))
  return [...take(sets[0], 10), ...take(sets[1], 5), ...take(sets[2], 1)].map((i) => '1:' + i)
}

// Evidence, four clauses, the faulty span, replacement and diagnostic category.
const errata = [
  [
    '宋人记载蜀地铁钱沉重，商人以可兑付的交子方便交易。',
    ['北宋时期，', '四川商人', '为应对一条鞭法，', '使用交子。'],
    2,
    '为减轻携带铁钱的负担，',
    '时空错位',
    '一条鞭法推行于明代。',
  ],
  [
    '清末学堂增设西学课程，1905年清政府宣布废除科举。',
    ['科举废除后，', '清末新式学堂', '开始教授西学，', '教育转型已经起步。'],
    2,
    '继续教授西学，',
    '时空错位',
    '新式学堂和西学课程早于科举废除，注意“开始”的时间边界。',
  ],
  [
    '《权利法案》规定，未经议会同意，国王不得征税。',
    ['英国议会', '通过法律限制王权，', '国王失去全部权力，', '议会的地位提高。'],
    2,
    '国王征税须获议会同意，',
    '程度失当',
    '限制一项权力，不足以说明全部权力消失。',
  ],
  [
    '鸦片战争后，东南沿海部分地区土纱受到进口机制棉纱冲击。',
    ['进口机制棉纱', '冲击了传统纺织，', '当地自然经济彻底解体，', '部分家庭调整生产。'],
    2,
    '当地自然经济逐渐解体，',
    '程度失当',
    '分解是渐进过程，材料只反映局部环节。',
  ],
  [
    '宋初常派中央文官担任知州，另设通判监督。',
    ['宋代派文官任知州，', '以通判监督，', '这组措施', '直接体现了相权的分割。'],
    3,
    '加强了中央对地方的控制。',
    '概念错置',
    '看措施的作用对象。知州是地方长官。',
  ],
  [
    '上级依官员的德行、断狱、治水等表现评定等第，用于升降。',
    ['这是科举考试，', '既看品行，', '也看具体政绩，', '结果影响职务升降。'],
    0,
    '这是官员考课，',
    '概念错置',
    '在任官员业绩考核和选拔入仕要区分。',
  ],
  [
    '遗址出土一枚来自远方的银币，具体流入路线不详。',
    ['银币产于外地，', '最终进入这一遗址，', '可能有跨地区往来，', '可以断定由墓主亲自携回。'],
    3,
    '具体携带者有待考证。',
    '无据而立',
    '物流可以经过多次转手。',
  ],
  [
    '企业章程明确女工每日工时不得超过八小时，尚未找到考勤簿。',
    ['章程为女工', '规定了工时上限，', '工厂严格遵守上限，', '这份章程可用于研究劳动制度。'],
    2,
    '实际工时仍需查证，',
    '无据而立',
    '规定属于规范层面，执行需另找证据。',
  ],
  [
    '从上海某校的课程表可见，学校同时开设经学和算学。',
    ['全国所有学校', '开设新旧两类课程，', '经学与算学并列，', '可见教育转型的痕迹。'],
    0,
    '上海这所学校',
    '以偏概全',
    '只有一个学校的样本，不能推及全国。',
  ],
  [
    '某县调查的三个村庄中，农户都有种桑售茧的记录。',
    ['在这个县，', '所有村庄', '都有农户种桑售茧，', '生产与市场发生联系。'],
    1,
    '受访的三个村庄',
    '以偏概全',
    '抽样范围和结论范围应匹配。',
  ],
  [
    '先有矿井排水难题，工匠随后改进蒸汽机帮助排水。',
    ['矿井需要排水，', '工匠改进蒸汽机，', '前者由后者引起，', '技术在矿井中得到应用。'],
    2,
    '前者推动了后者，',
    '因果倒置',
    '需求在前，技术改进在后。',
  ],
  [
    '铁路跨区运营造成协调时刻的需要，从而推动标准时间推广。',
    ['铁路跨区运营', '是推行标准时间的结果，', '统一时刻表', '又方便了线路衔接。'],
    1,
    '推动了标准时间的推广，',
    '因果倒置',
    '区分最初的动力与后续的反馈作用。',
  ],
  [
    '设问要求解释咖啡馆的信息功能。报纸、船期和保险消息均在馆内流传。',
    ['店内有人读报，', '也有人谈论船期，', '商人交换保险信息，', '因此答题应突出饮品口感。'],
    3,
    '因此答题应突出资讯交流。',
    '主旨偏离',
    '紧扣设问限定的信息功能。',
  ],
  [
    '设问要求说明战时工厂迁移的直接目的。机器和工人被转移到西南以恢复生产。',
    ['答题应围绕战后城市旅游展开，', '工厂迁往西南，', '设备和技工得到保存，', '生产得以继续。'],
    0,
    '答题应围绕保存工业力量展开，',
    '主旨偏离',
    '先确定设问要求的是战时目的。',
  ],
]
function proofCard(i) {
  let [text, parts, bad, fix, trap, why] = errata[i]
  return {
    key: '4:' + i,
    g: 2,
    ask: text,
    opts: parts,
    ans: parts[bad],
    note: trap + '　' + why + ' 修订为「' + fix + '」',
    source: '朱笔校勘 · 点击一处错误',
    proof: true,
  }
}

// Shared client and classroom rules. Practice points never spend the wardrobe wallet.
function streakInfo(items, answers, order, raw = false) {
  let points = 0,
    combo = 0,
    miss = 0,
    delta = 0,
    peak = 0,
    bonus = 0,
    lost = 0
  for (let j of order || answers.keys()) {
    const b = items[j],
      a = answers[j]
    if (!Number.isInteger(a) || a < 0) continue
    if (!raw && b.excluded) {
      delta = 0
      continue
    }
    if (b.opts[a] === b.ans) {
      miss = 0
      peak = Math.max(peak, ++combo)
      delta = combo >= 2 ? 6 : 4
      bonus += delta - 4
    } else {
      combo = 0
      delta = ++miss >= 2 ? -Math.min(2, points) : 0
      lost -= delta
    }
    points += delta
  }
  return { points, combo, miss, delta, peak, bonus, lost }
}
function rankParts(p) {
  const xp = p.side[0].xp + p.side[1].xp,
    rep = p.side[0].rep + p.side[1].rep
  const rows = [
    ['学识', xp, 1800, 300],
    ['声望', rep, 600, 150],
    ['积分', p.points || 0, 2400, 200],
    ['有效首答率', p.rated.total ? Math.round((p.rated.right * 100) / p.rated.total) : 0, 100, 150],
    ['通关', Object.values(p.best).filter((b) => b.stars).length, 24, 100],
    ['订正', p.estate.fixed, 25, 60],
    ['论道胜场', p.wins, 15, 40],
  ]
  return rows.map(([label, value, cap, weight], j) => ({
    label,
    value,
    cap,
    weight,
    earned: Math.round(
      weight * Math.min(1, j === 3 ? p.rated.right / Math.max(60, p.rated.total) : value / cap),
    ),
  }))
}

// An event remains the same fact when the learner changes the prompt direction.
function factKey(k) {
  return k.replace(/^[023]:/, 't:')
}
function planCredit(p, r) {
  const { type, g, i, items } = r,
    at = r.at || Date.now(),
    d = day(at)
  const history = p.days[d] || {},
    counter = type === 'level' ? 'l' + i : type + g
  const runs = history[counter] || 0,
    rate = type === 'level' ? [1, 0.5, 0.25][runs] || 0 : runs < 4 ? 1 : 0
  const seen = new Set()
  const flags = items.map(({ key }) => {
    const id = factKey(key),
      w = p.wrong[key],
      due = !!w && w.due <= at
    const slot = (due ? 'r:' : 'f:') + id
    const reason = seen.has(id)
      ? '同轮重复'
      : w && !due
        ? '未到复习时间'
        : type === 'review' && !due
          ? '自由练习'
          : history[slot] || history['r:' + id]
            ? '今日已计'
            : !rate
              ? '今日次数已满'
              : ''
    seen.add(id)
    return { due, slot, reason }
  })
  const used = flags.filter((f) => !f.reason).length
  return { d, counter, flags, used, factor: used ? rate : 0 }
}
function prepareCredit(p, r) {
  const plan = planCredit(p, r)
  r.items.forEach((b, j) => (b.excluded = plan.flags[j].reason))
  r.factor = plan.factor
  return r
}
const topicSets = [
  ['先秦至秦汉', 36, 43, 0],
  ['魏晋至宋元', 43, 49, 0],
  ['明清与晚清变局', 49, 56, 0],
  ['民国与革命', 56, 61, 0],
  ['新中国与改革', 61, 66, 0],
  ['古代与中古世界', 66, 72, 1],
  ['近代世界的形成', 72, 78, 1],
  ['工业化与经济政策', 78, 83, 1],
  ['战后重建与全球联系', 83, 86, 1],
  ['史料辨析与论证', 86, 96, 2],
]
function topicOf(k) {
  const i = +k.slice(2)
  return k.startsWith('1:') ? topicSets.findIndex(([, a, b]) => a <= i && i < b) : -1
}
function unseenFirst(p, keys) {
  const h = p.days[day()] || {}
  const weight = (k) =>
    p.wrong[k] ? 3 : h['f:' + factKey(k)] || h['r:' + factKey(k)] ? 2 : p.seen34?.[k] ? 1 : 0
  return mix(keys).sort((a, b) => weight(a) - weight(b))
}
// Only completed rounds are kept. No classroom rewards are attached to self-study.
const cases33 = [
  'cause-cn-weight',
  'cause-cn-zone',
  'cause-world-factory',
  'cause-world-vote',
  'cause-theme-metre',
  'cause-theme-post',
]
function studyValid(key, a) {
  const option = (x) => Number.isInteger(x) && x >= 0 && x < 3
  return (
    Array.isArray(a) &&
    (cases33.includes(key)
      ? a.length === 2 && a.every(option)
      : /^web[0-3]$/.test(key) &&
        a.length === 6 &&
        a.every((z) => Array.isArray(z) && z.length === 2 && option(z[0]) && [0, 1].includes(z[1])))
  )
}
function recordStudy(p, key, answers) {
  check(typeof key === 'string' && studyValid(key, answers), '练习记录格式错误')
  if (!p.study) p.study = {}
  const rounds = (p.study[key]?.rounds || 0) + 1
  p.study[key] = { rounds, answers }
}

function validCfg(v) {
  check(
    typeof v.limit === 'boolean' &&
      [v.start, v.end].every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)) &&
      v.start !== v.end &&
      typeof v.task === 'string' &&
      v.task.length <= 38 &&
      Number.isInteger(v.lesson),
    '请填写有效时段和任务',
  )
}
export {
  fresh,
  check,
  day,
  stamp,
  makeRun,
  finish,
  apply,
  recordStudy,
  metrics,
  dayBest,
  prize,
  validCfg,
  openNow,
  factKey,
  planCredit,
}
