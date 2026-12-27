// Public rendering bridge. The server supplies ownership; no changes to balances or unlocks here.
globalThis.ShituLook = (() => {
  const images = new Map()
  async function image(src) {
    if (!images.has(src)) {
      const im = new Image()
      im.src = src
      images.set(
        src,
        im.decode().then(() => im).catch(e=>{
          if(images.get(src)===promise) images.delete(src)
          throw e
        }),
      )
      const promise=images.get(src)
      if (images.size > 8) images.delete(images.keys().next().value)
    } else {
      const entry=images.get(src)
      images.delete(src)
      images.set(src,entry)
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
      '<canvas width="160" height="'+(avatar?160:240)+'" class="look4" role="img" aria-label="' +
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
  function sourceWidth(m) {
    if (Tailor.isMix(m.characterId,m.cut)) return 1200
    if (m.cut) return m.characterId === 1 ? (m.cut[0]===0 ? 1024 : 724) : 684
    if (ShituA3.supports(m.characterId,m)) return 1024
    return 800
  }
  // All drawing commands use the same virtual viewport, without flattening to 800 px first.
  async function render(m, { width=sourceWidth(m), head=false }={}) {
    const frame = document.createElement('canvas')
    frame.width = width
    frame.height = head ? width : Math.round(width * 1.5)
    const ctx = frame.getContext('2d')
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    if (head) {
      const [x, y] = m.cut ? [50, 11] :
        m.layered && m.characterId === 1 ? [51, 13] : faces[m.characterId][m.outfit]
      const size = 330
      ctx.scale(width / size, width / size)
      ctx.translate(size / 2 - x * 8, -Math.max(0, y * 12 - size / 2))
    } else ctx.scale(frame.width / 800, frame.height / 1200)
    if (m.cut) await Tailor.draw(ctx, m, image)
    else if (ShituA3.supports(m.characterId,m)) await ShituA3.draw(ctx,m)
    else if (m.layered && globalThis.DressLayers?.[m.characterId]) await layers(ctx, m)
    else {
      await legacy(ctx, m)
      if (m.layered) ShituA3.tailor(ctx,m)
    }
    return frame
  }
  const active = new WeakMap()
  const frames = [new Map(),new Map()]
  const work=[]
  let running=0
  function pump() {
    while (running < 3 && work.length) {
      const task=work.shift()
      running++
      task().finally(()=>{ running--; pump() })
    }
  }
  function request(node) {
    if (!node.isConnected || !node.dataset.figure) return
    const profile=node.dataset.figure, m=JSON.parse(decodeURIComponent(profile)),
      head=node.dataset.avatar==='1', dpr=window.devicePixelRatio || 1,
      css=Math.min(node.clientWidth, node.clientHeight * (head ? 1 : 2/3)),
      width=head ? Math.min(300,Math.max(80,Math.ceil(css*dpr))) :
        Math.min(sourceWidth(m),Math.max(64,Math.ceil(css*dpr/2)*2)),
      cache=frames[Number(head)], key=width+':'+profile
    const old=active.get(node)
    if(old?.key===key && old?.head===head && node.dataset.ready!=='error')return
    const token={key,head}
    active.set(node,token)
    const current=()=>active.get(node)===token && node.isConnected && node.dataset.figure===profile
    delete node.dataset.ready
    const found=cache.get(key)
    const promise=found || new Promise((resolve,reject)=>{
      work.push(async()=>{
        try{resolve(await render(m,{width,head}))}catch(e){reject(e)}
      })
      pump()
    })
    cache.delete(key)
    cache.set(key,promise)
    // Worst case 3 × 1200 × 1800 RGBA plus 12 small portraits. Never reuse one for the other.
    if(cache.size>(head?12:3))cache.delete(cache.keys().next().value)
    promise.then(frame=>{
      if(!current())return
      node.width=frame.width
      node.height=frame.height
      node.getContext('2d').drawImage(frame,0,0)
      node.dataset.ready='1'
      node.dataset.nativeWidth=sourceWidth(m)
      node.dataset.displayDpr=String(dpr)
      node.dataset.pipeline=Tailor.isMix(m.characterId,m.cut)?'capsule':m.cut?'atlas':ShituA3.supports(m.characterId,m)?'original':'legacy'
      if(!head)Tailor.animate(node,m,current)
    }).catch(error=>{
      if(cache.get(key)===promise)cache.delete(key)
      if(!current())return
      node.dataset.ready='error'
      node.setAttribute('aria-label',m.name+' · 原图加载失败')
      node.width=320; node.height=head?320:480
      const ctx=node.getContext('2d')
      ctx.fillStyle='#efcd8e'
      ctx.font='22px sans-serif'
      ctx.textAlign='center'
      ctx.fillText('原图加载失败',160,node.height/2)
      console.warn('外观未加载',error)
    })
  }
  const observer=globalThis.ResizeObserver && new ResizeObserver(entries=>{
    for(const {target} of entries) {
      if(target.isConnected)request(target)
      else observer.unobserve(target)
    }
  })
  function hydrate(root) {
    for (const node of root.querySelectorAll('canvas[data-figure]')) {
      request(node)
      observer?.observe(node)
    }
  }
  window.addEventListener('resize',()=>hydrate(document),{passive:true})
  window.addEventListener('online',()=>hydrate(document))
  async function save(v, preview) {
    const canvas=await render(model(v,preview))
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    if (!blob) throw Error('导出失败，请稍后重试')
    const a=document.createElement('a')
    a.download='史途形象.png'
    a.href=URL.createObjectURL(blob)
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  return { model, markup, hydrate, render, save, image }
})()
