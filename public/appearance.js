// Public rendering bridge. The server supplies ownership; no changes to balances or unlocks here.
globalThis.ShituLook = (() => {
  const images = new Map()
  async function image(src) {
    if (!images.has(src)) {
      const im = new Image()
      im.src = src
      images.set(
        src,
        im.decode().then(() => im),
      )
      if (images.size > 48) images.delete(images.keys().next().value)
    }
    return images.get(src)
  }
  function model(v, preview) {
    const characterId = v.characterId ?? v.hero ?? 1,
      outfit = v.outfit ?? 1
    const gear = v.gear || [],
      skin = v.skin || [],
      decor = v.decor || []
    const studio = v.studio ?? null
    const slots = {}
    for (const id of [...gear, ...skin]) {
      const [grade, family, slot] = id.split('·')
      slots[slot] = { id, grade, family, artFamily: family === '商' ? '匠' : family }
    }
    // The legacy two-colour slot index is kept for old masters. Merchant clothing has its own panel.
    const merchant =
      !!(preview || v.layered) &&
      !studio &&
      slots.衣?.family === '商' &&
      (!v.cut || v.customCut === false)
    return {
      characterId,
      merchant,
      name: ShuRules.names[characterId],
      outfit,
      defaultSet: 1,
      layered: !!preview || !!v.layered,
      gear,
      skin,
      slots,
      studio,
      cut: merchant
        ? [2, -1, slots.冠?.family === '商' ? 2 : -1, slots.佩?.family === '商' ? 0 : -1]
        : v.cut || (characterId >= 4 ? [1, -1, -1, -1] : null),
      look: preview || v.look || [0, 0, 0, 0],
      skirt: decor.includes('裙摆') && (!studio || !!studio[1]),
      earrings: decor.includes('耳饰') && (!studio || !!studio[2]),
      fan: decor.includes('团扇') && (!studio || !!studio[3]),
      dye: studio && !studio[4] ? '' : decor.filter((x) => x.endsWith('染料')).at(-1) || '',
    }
  }
  function markup(v, { preview, avatar = false, height = 0 } = {}) {
    const value = model(v, preview)
    return (
      '<canvas class="look4" role="img" aria-label="' +
      value.name +
      '" data-avatar="' +
      Number(avatar) +
      '" data-figure="' +
      encodeURIComponent(JSON.stringify(value)) +
      '" ' +
      (height ? 'style="height:' + height + 'px;width:auto;max-width:100%;margin:auto"' : '') +
      '></canvas>'
    )
  }
  async function legacy(c, m) {
    let src = getComputedStyle(document.documentElement)
      .getPropertyValue('--c' + m.characterId + m.outfit)
      .trim()
    src = src.replace(/^url\(["']?/, '').replace(/["']?\)$/, '')
    const img = await image(src),
      scale = Math.min(800 / img.width, 1200 / img.height)
    c.drawImage(
      img,
      (800 - img.width * scale) / 2,
      1200 - img.height * scale,
      img.width * scale,
      img.height * scale,
    )
  }
  async function layers(c, m) {
    const data = globalThis.DressLayers?.[m.characterId]
    const [hair, hat, coat, boot] = m.look
    const variant = (k, d) => (m.slots[k] ? Number(m.slots[k].artFamily === '匠') : d)
    const parts = [hair, variant('冠', hat), variant('衣', coat), variant('履', boot)]
    const tint = { 染料: '#ffc263', 匠系染料: '#d0aaff', 商系染料: '#ff715b', 星系染料: '#4af2ee' }[
      m.dye
    ]
    if (tint) {
      c.strokeStyle = tint
      c.lineWidth = 10
      c.beginPath()
      c.ellipse(400, 570, 352, 522, 0, 0, Math.PI * 2)
      c.stroke()
    }
    if (!data) {
      const svg = avatar40(parts, 1200).replace('<svg ', '<svg width="800" ')
      c.drawImage(
        await image('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)),
        0,
        0,
        800,
        1200,
      )
    } else {
      const ids = [
        'back' + hair,
        'body',
        'boot' + parts[3],
        'lower',
        m.skirt ? 'skirt' : null,
        'coat' + parts[2],
        m.slots.佩 ? 'pendant' + variant('佩', 0) : null,
        'hand',
        'hair' + hair,
        'hat' + parts[1],
        m.earrings ? 'earrings' : null,
        m.fan ? 'fan' : null,
      ].filter((k) => k && data[k])
      for (const im of await Promise.all(ids.map((id) => image(data[id]))))
        c.drawImage(im, 0, 0, 800, 1200)
    }
    const path = (s, fill) => {
      let p = new Path2D(s)
      c.fillStyle = fill
      c.strokeStyle = '#fdda88'
      c.lineWidth = 10
      c.fill(p)
      c.stroke(p)
    }
    if (m.skirt && !data?.skirt) path('M230 823Q400 906 570 823L641 995Q400 1110 159 995Z', '#743b49')
    if (m.slots.佩 && !data?.['pendant' + variant('佩', 0)])
      path('M400 720l-34 64 34 64 34-64Z', variant('佩', 0) ? '#fa7764' : '#5cd7cf')
    if (m.earrings && !data?.earrings)
      for (const x of [194, 606]) path('M' + x + ' 370l-18 64 18 40 18-40Z', '#66d7d0')
    if (m.fan && !data?.fan) {
      c.strokeStyle = '#c69752'
      c.lineWidth = 14
      c.stroke(new Path2D('M680 833l-60-222'))
      c.beginPath()
      c.arc(620, 602, 108, 0, Math.PI * 2)
      c.fillStyle = '#ffebbd'
      c.fill()
      c.stroke()
      c.fillStyle = '#914537'
      c.font = '88px serif'
      c.textAlign = 'center'
      c.fillText('史', 620, 630)
    }
  }
  async function render(m) {
    const frame = document.createElement('canvas')
    frame.width = 800
    frame.height = 1200
    const ctx = frame.getContext('2d')
    if (m.cut) {
      await Tailor.draw(ctx, m, image)
      return frame
    }
    const adapter = globalThis.ShituA3
    if (adapter?.supports?.(m.characterId, m)) {
      ctx.save()
      try {
        if ((await adapter.draw(ctx, m)) !== false) return frame
      } catch (e) {
        console.warn('A3 资源不可用，使用后备外观', e)
      } finally {
        ctx.restore()
      }
      ctx.clearRect(0, 0, 800, 1200)
    }
    if (m.layered && globalThis.DressLayers?.[m.characterId]) await layers(ctx, m)
    else {
      await legacy(ctx, m)
      if (m.layered) adapter?.tailor?.(ctx, m)
    }
    return frame
  }
  function hydrate(root) {
    const cache = new Map()
    for (const node of root.querySelectorAll('canvas[data-figure]')) {
      const key = node.dataset.figure,
        m = JSON.parse(decodeURIComponent(key)),
        head = node.dataset.avatar === '1'
      if (!cache.has(key)) cache.set(key, render(m))
      cache
        .get(key)
        .then((frame) => {
          if (!node.isConnected) return
          node.width = head ? 150 : 800
          node.height = head ? 150 : 1200
          const ctx = node.getContext('2d')
          if (head) {
            const [x, y] = m.cut
                ? [50, 11]
                : m.layered && m.characterId === 1
                  ? [51, 13]
                  : faces[m.characterId][m.outfit],
              size = 330
            ctx.drawImage(
              frame,
              x * 8 - size / 2,
              Math.max(0, y * 12 - size / 2),
              size,
              size,
              0,
              0,
              150,
              150,
            )
          } else ctx.drawImage(frame, 0, 0)
          node.dataset.ready = '1'
          if (!head) globalThis.Tailor?.animate(node, m)
        })
        .catch((e) => {
          node.dataset.ready = 'error'
          console.error(e)
        })
    }
  }
  async function save(v, preview) {
    const canvas = await render(model(v, preview)),
      a = document.createElement('a')
    a.download = '史途形象.png'
    a.href = canvas.toDataURL()
    a.click()
  }
  return { model, markup, hydrate, render, save, image }
})()
