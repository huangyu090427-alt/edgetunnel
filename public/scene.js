// Two virtual 1600 x 960 stages. No portrait texture is used as a landscape.
globalThis.paintCity4 = function (canvas, west) {
  const c = canvas.getContext('2d'),
    W = 1600,
    H = 960
  canvas.width = 1920
  canvas.height = 1152
  c.scale(1.2, 1.2)
  let seed = west ? 8669 : 843
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
  const fill = (color, x, y, w, h) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const poly = (d, color, line, l = 1) => {
    const p = new Path2D(d)
    if (color) {
      c.fillStyle = color
      c.fill(p)
    }
    if (line) {
      c.strokeStyle = line
      c.lineWidth = l
      c.stroke(p)
    }
  }
  const circ = (x, y, r, color) => {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  function grad(x, y, a, b, colors) {
    const g = c.createLinearGradient(x, y, a, b)
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
    return g
  }
  function glow(x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, col)
    g.addColorStop(1, '#ffeac200')
    circ(x, y, r, g)
  }
  const gold = west ? '#baf0ff' : '#ffe1a2',
    roof = west ? '#152944' : '#48273a',
    shadow = west ? '#101d38' : '#301f33'
  fill(
    grad(
      0,
      0,
      0,
      660,
      west
        ? ['#080e2c', '#27376b', '#4b78ad', '#c9b6c1', '#d69281']
        : ['#101733', '#573047', '#cd6655', '#ffbd77', '#fce19c'],
    ),
    0,
    0,
    W,
    H,
  )
  const sunX = west ? 1025 : 586,
    sunY = west ? 216 : 251
  glow(sunX, sunY, 320, west ? '#e0f8ff75' : '#ffbf5ebb')
  for (let i = 0; i < 420; i++) {
    const x = rnd() * W,
      y = rnd() * 360,
      r = rnd() ** 3 * 1.25
    c.globalAlpha = 0.25 + rnd() * 0.7
    circ(x, y, r, gold)
    if (i % 27 === 0) {
      fill(gold, x - 4, y, 8, 0.6)
      fill(gold, x, y - 5, 0.6, 10)
      glow(x, y, 12, gold + '88')
    }
  }
  c.globalAlpha = 1
  circ(sunX, sunY, west ? 58 : 83, west ? '#f5fbff' : '#fff2ba')
  glow(sunX, sunY, 140, west ? '#b7f6ff49' : '#fff59c7d')
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W,
      y = 120 + rnd() * 415,
      w = 40 + rnd() * 320,
      h = rnd() * 15
    c.save()
    c.translate(x, y)
    c.rotate(-0.065)
    const f = grad(0, 0, 0, h * 2, [gold + '00', gold + '2f', gold + '00'])
    poly(
      'M-' + w + ' ' + h + 'Q0 ' + -h * 0.38 + ' ' + w + ' 0 Q' + w / 4 + ' ' + h + ' 0 ' + h * 2 + 'Z',
      f,
    )
    c.restore()
  }
  // Faint ridges recede into the waterline.
  for (let n = 0; n < 5; n++) {
    const y = 405 + n * 54
    let d = 'M0 760',
      j = 0
    for (let x = 0; x <= W; x += 4) {
      j = 0.86 * j + 9 * (rnd() - 0.5)
      const a =
        Math.sin(x * 0.009 + n * 2) * 29 +
        Math.cos(x * 0.026 + n * 15) * 12 +
        Math.sin(x * 0.002 + 3 * n) * 32
      d += ' L' + x + ' ' + (y + a - (50 * Math.abs(x - 800)) / 800 + j)
    }
    poly(
      d + ' L1600 760Z',
      grad(0, y - 62, 0, y + 91, [west ? '#1d366785' : '#732f4587', west ? '#abcff872' : '#ffcc7585']),
    )
  }
  for (let i = 0; i < 13; i++) {
    const x = (west ? 475 : 1115) + rnd() * 195,
      y = 123 + rnd() * 144,
      size = 3 + rnd() * 9
    c.save()
    c.translate(x, y)
    c.rotate(rnd() - 0.35)
    c.scale(size, size)
    poly('M-1 -.4Q-.35 -.5 0 0 Q.32 -.8 1 -.7 Q.4 -.52 .03 .21Q-.38 -.23 -1 -.4', shadow + 'd9')
    c.restore()
  }
  function windows(x, y, w, h, cols, rows) {
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const u = x + ((i + 0.25) * w) / cols,
          v = y + ((j + 0.2) * h) / rows
        fill(
          rnd() > 0.32 ? (rnd() > 0.7 ? '#f9ce83' : '#c98850') : '#100f23',
          u,
          v,
          (w / cols) * 0.48,
          (h / rows) * 0.56,
        )
      }
  }
  function pagoda(x, y, z, n) {
    c.save()
    c.translate(x, y)
    c.scale(z, z)
    fill(shadow, -2, -n * 41 - 41, 4, 55)
    for (let i = 1; i < 6; i++) circ(0, -n * 41 - 45 + i * 7, i * 0.95, roof)
    for (let i = n - 1; i >= 0; i--) {
      const a = -41 * (i + 1),
        b = 66 - i * 4
      fill(roof, -b * 0.55, a, 1.1 * b, 48)
      windows(-b * 0.5, a + 8, b, 23, 9, 1)
      fill('#b97043', -b * 0.62, a + 31, 1.24 * b, 3)
      fill(shadow, -b * 0.64, a + 34, 1.28 * b, 4)
      for (let j = -2; j <= 2; j++) fill('#29162a', j * b * 0.22 - 2, a, 4, 36)
      const top = a - (i === n - 1 ? 44 : 24)
      const path =
        'M' +
        -b +
        ' ' +
        (a - 12) +
        'Q' +
        -b * 0.78 +
        ' ' +
        (a + 7) +
        ' 0 ' +
        top +
        ' Q' +
        b * 0.78 +
        ' ' +
        (a + 7) +
        ' ' +
        b +
        ' ' +
        (a - 12) +
        ' Q' +
        b * 0.82 +
        ' ' +
        (a + 7) +
        ' 0 ' +
        (a + 6) +
        ' Q' +
        -b * 0.82 +
        ' ' +
        (a + 7) +
        ' ' +
        -b +
        ' ' +
        (a - 12)
      poly(path, grad(0, top, 0, a + 7, [roof, '#27192b']), '#f4ae5c', 1.4)
      for (const side of [-1, 1]) {
        fill(shadow, side * b * 0.85, a - 2, 1, 12)
        circ(side * b * 0.85, a + 10, 2.8, '#ffbf60')
        glow(side * b * 0.85, a + 10, 10, '#ffa12590')
      }
    }
    c.restore()
  }
  function spire(x, y, z, clock) {
    c.save()
    c.translate(x, y)
    c.scale(z, z)
    fill(roof, -26, -210, 52, 213)
    windows(-24, -152, 48, 145, 5, 8)
    for (let k = -2; k <= 2; k++) fill('#0c1a30', k * 13 - 1, -214, 3, 218)
    for (const u of [-25, 25]) {
      poly('M' + (u - 4) + ' -204 L' + u + ' -245 L' + (u + 4) + ' -204Z', shadow, gold, 0.5)
      fill('#986d53', u - 1, -210, 1.5, 210)
    }
    poly('M-25 -208L-13 -240L-8 -244L0 -300L8 -244L13 -240L25 -208Z', shadow, '#b98662', 1)
    for (const v of [-210, -205, -159, -153, -120, -114]) fill('#a47a58', -29, v, 58, 2)
    if (clock) {
      circ(0, -181, 19, '#bb8754')
      circ(0, -181, 16, '#ffe4a0')
      for (let i = 0; i < 12; i++)
        circ(13 * Math.cos((i * Math.PI) / 6), -181 + 13 * Math.sin((i * Math.PI) / 6), 1, shadow)
      poly('M-6 -185L0 -181L0 -195', null, shadow, 1.8)
      glow(0, -181, 30, '#fff6d24d')
    } else windows(-21, -202, 42, 39, 4, 2)
    c.restore()
  }
  for (let row = 0; row < 3; row++) {
    c.globalAlpha = 0.34 + row * 0.23
    for (let x = 0; x < W; ) {
      const y = 559 + row * 44 - rnd() * 74,
        w = 24 + rnd() * 100
      fill(roof, x, y, w, 708 - y)
      windows(x, y + 2, w, 70, Math.floor(w / 7), 4)
      if (west) {
        for (let j = x; j < x + w; j += 12) fill(roof, j, y - 10, 6, 14)
        if (rnd() < 0.4) spire(x + w * 0.5, y + 24, 0.23 + rnd() * 0.38, false)
      } else {
        poly(
          'M' +
            (x - 10) +
            ' ' +
            (y - 13) +
            'q25 11 37 -12h' +
            (w - 54) +
            'q15 23 37 12l-10 18h-' +
            w +
            'Z',
          shadow,
          '#ffc380',
          0.9,
        )
        if (rnd() < 0.24) pagoda(x + w / 2, y + 16, 0.22 + rnd() * 0.37, 3)
      }
      x += w
    }
  }
  c.globalAlpha = 1
  if (west) {
    spire(1130, 664, 1.28, true)
    spire(544, 659, 0.93, false)
    spire(474, 673, 0.7, false)
  } else {
    pagoda(1138, 622, 1.1, 6)
    pagoda(474, 609, 0.72, 5)
    pagoda(1260, 650, 0.94, 3)
  }
  fill(grad(0, 603, 0, 680, ['#fcdb9b00', west ? '#99b6d680' : '#ffbd7777']), 0, 603, W, 80)
  // Lake reflection uses a single offscreen copy and individually displaced scanlines.
  const copy = document.createElement('canvas')
  copy.width = W
  copy.height = 680
  copy.getContext('2d').drawImage(canvas, 0, 0, W, H)
  fill(grad(0, 680, 0, 960, [west ? '#6684ae' : '#d88262', '#0d132d']), 0, 680, W, 280)
  c.globalAlpha = 0.5
  for (let y = 0; y < 280; y += 2)
    c.drawImage(copy, 0, 677 - y * 1.5, W, 2, (rnd() - 0.5) * (4 + y / 4), 680 + y, W, 2)
  for (let i = 0; i < 770; i++) {
    c.globalAlpha = rnd() * 0.5
    fill(gold, rnd() * W, 680 + rnd() * 240, rnd() * 31, 0.8)
  }
  c.globalAlpha = 1
  for (const edge of [0, 1]) {
    c.save()
    c.translate(edge ? 1600 : 0, 0)
    c.scale(edge ? -1 : 1, 1)
    if (west) {
      spire(112, 720, 1.8, true)
      spire(192, 712, 1.2, false)
    } else {
      pagoda(123, 696, 1.57, 7)
      pagoda(244, 736, 1.16, 5)
    }
    for (let i = 0; i < 8; i++) {
      const x = i * 62,
        y = 690 + 13 * i
      fill(shadow, x, y, 64, 300)
      fill('#cc925a', x, y, 60, 2)
      if (i % 2 === 0) {
        fill(shadow, x + 22, y - 50, 5, 52)
        fill('#ef9857', x + 13, y - 45, 22, 29)
        fill(shadow, x + 8, y - 47, 32, 5)
        glow(x + 24, y - 30, 46, '#ff9031ba')
      }
    }
    c.restore()
  }
  fill(grad(0, 670, 0, 950, ['#11172a00', '#0c1429']), 0, 670, W, 290)
}
