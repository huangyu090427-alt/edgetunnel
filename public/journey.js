globalThis.Journey = (() => {
  const V = Voyage,
    S = ShuRules
  const prefs = (k, v) => {
    try {
      if (v === undefined) return localStorage[k]
      localStorage[k] = +v
    } catch {}
  }
  let selected = -1,
    burst = '',
    sound,
    muted = prefs('mute6') === '1',
    low = prefs('low6') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches
  function wake() {
    try {
      if (!muted) {
        sound ??= new AudioContext()
        sound.resume().catch(() => {})
      }
    } catch {}
  }
  function cue(f = 670) {
    if (!sound || muted) return
    const osc = sound.createOscillator(),
      gain = sound.createGain(),
      t = sound.currentTime
    osc.type = 'sine'
    osc.frequency.value = f
    osc.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.24)
    gain.gain.setValueAtTime(0.055, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48)
    osc.connect(gain).connect(sound.destination)
    osc.start(t)
    osc.stop(t + 0.5)
  }
  const controls = (btn) =>
    '<div class="settings6">' +
    btn(muted ? '音效 · 关' : '音效 · 开', () => {
      muted = !muted
      prefs('mute6', muted)
      wake()
      cue()
    }) +
    btn(low ? '动态 · 减弱' : '动态 · 完整', () => {
      low = !low
      prefs('low6', low)
    }) +
    '</div>'
  const dust = (n, char) =>
    Array.from(
      { length: n },
      (_, i) =>
        '<i style="--x:' +
        Math.round(Math.cos(i * 2.4) * (40 + 4 * i)) +
        'px;--y:' +
        Math.round(Math.sin(i * 2.4) * (40 + 4 * i)) +
        'px;--t:' +
        i * 23 +
        'ms">' +
        char +
        '</i>',
    ).join('')
  function show(main, west, hits) {
    const top = Math.max(...hits.map((h) => S.grades.indexOf(h.item.split('·')[0]))),
      g = top < 3 ? 0 : top < 7 ? 1 : top - 5
    cue(300 + g * 180)
    main.innerHTML =
      '<div class="rite6 ' +
      (west ? 'rose6' : 'seal6') +
      '" style="--light:' +
      ['#a1dee1', '#c4a9fc', '#fc8eff', '#ffcc4e'][g] +
      '"><div class="doors6"></div><div class="aura6"></div><b>' +
      (west ? '♛' : '敕') +
      '</b><div class="dust6">' +
      dust(12 + g * 10, west ? '✧' : '◆') +
      '</div><h2>' +
      (west ? '星 冕 赐 福' : '金 卷 开 宫') +
      '　·　' +
      ['流光', '华彩', 'SSS', 'SSR'][g] +
      '</h2><footer><button>快进</button><button>跳过演出</button></footer></div>'
    return new Promise((resolve) => {
      const end = () => {
        clearTimeout(timer)
        resolve()
      }
      let timer = setTimeout(end, low ? 90 : 1500 + g * 220)
      main.querySelectorAll('button').forEach(
        (b, i) =>
          (b.onclick = (e) => {
            e.stopPropagation()
            if (i) end()
            else {
              main.getAnimations({ subtree: true }).forEach((a) => (a.playbackRate = 5))
              clearTimeout(timer)
              timer = setTimeout(end, 280)
            }
          }),
      )
    })
  }
  function page(ctx) {
    const mod = V.modules.find((m) => m.tab === ctx.tab)
    if (mod) return mod.page({ ...ctx, controls, low, cue })
    const { m, tab, self, btn, send, face } = ctx,
      x = m.ex,
      h = x.hero,
      level = x.heroes[h]
    const nodes = V.paths[h],
      i = selected < 0 ? Math.min(level, 5) : selected,
      node = nodes[i]
    const links = nodes.map((node, j) => {
      const a = ((j - 1) * Math.PI) / 3
      return [250 + 195 * Math.cos(a), 250 + 195 * Math.sin(a)]
    })
    const progress = links.slice(0, level).join(' ')
    const detail = (k) => '第 ' + k.r + ' 轮有效练习 · ' + k.key + ' +' + k.v + ' / 日'
    return (
      '<div class="sky6"><div class="chart6"><svg viewBox="0 0 500 500"><circle cx="250" cy="250" r="225"/><circle cx="250" cy="250" r="180"/><path d="M' +
      links.join(' L') +
      ' Z"/><polyline points="' +
      progress +
      (level === 6 ? ' ' + links[0] : '') +
      '"/></svg>' +
      face(self) +
      links
        .map(
          ([a, b], j) =>
            '<span style="left:' +
            a / 5 +
            '%;top:' +
            b / 5 +
            '%" class="' +
            (j < level ? 'lit6 ' : '') +
            (j === i ? 'sel6' : '') +
            '">' +
            btn('ⅠⅡⅢⅣⅤⅥ'[j], () => {
              selected = j
            }) +
            '</span>',
        )
        .join('') +
      '</div><div class="book6"><small>命 轨　/　' +
      S.names[h] +
      '　✧　' +
      x.materials +
      ' 星印</small><h1>' +
      V.tracks[h] +
      '</h1><div class="nodes6">' +
      nodes
        .map((k, j) =>
          btn(
            (j < level ? '✦ ' : '◇ ') + k.name,
            () => {
              selected = j
            },
            j === i,
          ),
        )
        .join('') +
      '</div><h3>' +
      node.name +
      '　·　' +
      (i < level ? '已点亮' : (i ? '需 ' + nodes[i - 1].name : '初阶') + '　' + (i + 2) + ' 星印') +
      '</h3>' +
      detail(node) +
      '<br>每阶战力 +18，三星强化天赋，四星开放礼服。<p>当前 ' +
      level +
      ' 阶　战力 +' +
      level * 18 +
      (level < 6 ? ' → +' + (level + 1) * 18 : '　圆满') +
      '</p>' +
      btn(
        i < level ? '已生效' : '点亮 · ' + (i + 2) + ' 星印',
        async () => {
          await send('play.star', { hero: h, level })
          burst = 'star'
          selected = -1
        },
        i !== level || x.materials < i + 2,
      ) +
      '<details><summary>当前生效 · ' +
      level +
      ' 项</summary>' +
      nodes
        .slice(0, level)
        .map((k) => k.name + ' · ' + detail(k))
        .join('<br>') +
      '</details>' +
      controls(btn) +
      '</div></div>'
    )
  }
  function after(box, tab, m) {
    box.classList.toggle('low6', low)
    V.modules.find((m) => m.tab === tab)?.after?.(box, m, low)
    const x = m.ex
    const target = box.querySelector(burst === 'feed' ? '.bond5 .spirit5,.vista8 .spirit5' : '.chart6')
    if (target && (burst || (x.heroes[x.hero] === 6 && tab === 21))) {
      const feed = burst === 'feed'
      if (burst) cue(feed ? 780 : 530)
      if (!low) {
        target.classList.add(feed ? 'ate6' : 'link6')
        target.insertAdjacentHTML(
          'beforeend',
          '<div class="dust6">' +
            dust(22, feed ? '♥' : '✦') +
            (feed
              ? '<b>🍎</b>'
              : x.heroes[x.hero] === 6
                ? '<strong>' + V.tracks[x.hero] + ' · 圆满</strong>'
                : '') +
            '</div>',
        )
      }
    }
    burst = ''
  }
  return { page, after, wake, controls, show, reduced: () => low, hit: (k) => (burst = k) }
})()
