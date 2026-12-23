// Art direction in a common 645 x 215 contact sheet (valley uses native pixels).
// Crop out rails converging into the distance: we're looking sideways.
const panoramas = {
  forest: [0, 18, 645, 137, 17],
  valley: [0, 57, 836, 174, 13],
  lake: [88, 20, 540, 142, 12],
  bridge: [103, 34, 448, 105, 21],
  village: [0, 20, 645, 125, 24],
  industry: [0, 15, 645, 129, 27],
  city: [0, 0, 645, 129, 23],
  tunnel: [36, 28, 390, 132, 118],
}
const width = 836
const height = 164

function strip(length) {
  const canvas = document.createElement('canvas')
  canvas.width = length
  canvas.height = height
  return canvas.getContext('2d')
}

function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

function pine(ctx, x, base, size, random) {
  rect(ctx, '#161923', x - 1, base - size, 2, size)
  for (let y = 2; y < size * 0.94; y += 3) {
    const span = Math.sqrt(y) * 2.5 * (0.4 + random() * 0.66)
    for (let side of [-1, 1]) {
      for (let j = 0; j < span; j += 2) {
        const top = base - size + y + j * 0.5 + random() * 4
        rect(ctx, j < span * 0.4 ? '#0c1923' : '#11232d', x + side * j, top, 3, 3)
        if (random() < 0.24) rect(ctx, side === 1 ? '#28404a' : '#1a323b', x + side * j, top, 2, 2)
      }
    }
  }
}

function telegraphLine(ctx) {
  const poles = [360, 1260, 1874, 2900]
  const period = ctx.canvas.width
  for (const [index, x] of poles.entries()) {
    const end = poles[index + 1] ?? poles[0] + period
    // Continue the same sag across the wrap, including the last span.
    for (let i = x; i < end; i++) {
      const t = (i - x) / (end - x)
      const sag = t * (1 - t) * (end - x)
      rect(ctx, '#11192bc9', i % period, 22 + sag * 0.085, 1, 1)
      rect(ctx, '#11192b99', i % period, 38 + sag * 0.052, 1, 1)
    }
    mast(ctx, x, index === 1)
  }
}

function mast(ctx, x, signal) {
  rect(ctx, '#10141e', x, 0, 9, height)
  rect(ctx, '#544039', x + 1, 0, 2, height)
  for (const y of [26, 42]) {
    rect(ctx, '#141823', x - 22, y, 53, 5)
    for (let i = -18; i < 30; i += 11) {
      rect(ctx, '#161e2a', x + i, y - 6, 4, 6)
      rect(ctx, '#849296', x + i, y - 6, 3, 2)
    }
  }
  if (!signal) return
  rect(ctx, '#131722', x - 6, 58, 21, 44)
  rect(ctx, '#48505b', x - 5, 59, 2, 41)
  for (const y of [65, 77, 89]) rect(ctx, '#030c17', x, y, 9, 9)
  ctx.shadowColor = '#ff8037'
  ctx.shadowBlur = 12
  rect(ctx, '#ff5928', x + 1, 66, 7, 7)
  rect(ctx, '#ffdf94', x + 2, 67, 4, 4)
  ctx.shadowBlur = 0
}

function building(ctx, x, w, h, industrial, random) {
  const y = height - h
  rect(ctx, '#101a27', x, y, w, h)
  rect(ctx, '#30272b', x + 3, y, w * 0.65, h)
  for (let row = y + 3; row < height; row += 4) rect(ctx, '#1e1c25', x + 3, row, w * 0.65, 1)
  rect(ctx, '#181926', x + 12, y - 22, 9, 24)
  rect(ctx, '#46383a', x + 10, y - 23, 13, 3)
  const roof = industrial ? 5 : 20
  for (let i = 0; i < roof; i += 2) {
    rect(ctx, i % 6 ? '#1c2837' : '#2e3948', x - 5 + i, y - i, w + 10 - i * 2, 2)
  }
  rect(ctx, '#0b1421', x - 6, y, w + 12, 4)
  for (let k = x + 8; k < x + w - 13; k += 18) {
    for (let j = y + 10; j < height; j += 20) {
      rect(ctx, '#0a121d', k - 2, j - 2, 14, 16)
      rect(ctx, random() < 0.55 ? '#b36b36' : '#223041', k, j, 10, 12)
      rect(ctx, '#35232a', k + 4, j, 2, 12)
      rect(ctx, '#35232a', k, j + 4, 10, 2)
    }
  }
}

// Bake one irregularly spaced run per plane. No random generation or
// individual sprite draws in the frame loop.
export function makeLayers(scene, image) {
  let seed = 42
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const middle = strip(2363),
    near = strip(1729),
    track = strip(3167)
  const urban = ['industry', 'city'].includes(scene)
  if (scene === 'tunnel') {
    for (let x = 55; x < 1700; x += 340) {
      rect(near, '#0a1019', x, 0, 28, height)
      rect(near, '#393333', x, 0, 3, height)
      rect(near, '#9f5326', x + 6, 39, 16, 8)
      rect(near, '#ffe197', x + 8, 40, 12, 5)
    }
    return [[near.canvas, 245]]
  }
  if (urban || scene === 'village') {
    for (let x = 55; x < 2100; x += 230 + random() * 290) {
      building(middle, x, 70 + random() * 85, 28 + random() * (urban ? 48 : 24), urban, random)
      if (!urban) pine(middle, x - 25, height + 8, 88, random)
    }
  } else if (scene !== 'bridge') {
    for (let x = 45; x < 2300; x += 120 + random() * 300) {
      for (let i = 0; i < 4; i++)
        pine(middle, x + i * 12, height + 6, 19 + random() * (scene === 'lake' ? 26 : 62), random)
    }
  }
  // Silhouettes cut directly from the regional panorama retain the painted
  // windows, roof texture and warm light of the original buildings.
  const outlines = {
    forest: [
      350, 120, 376, 99, 422, 102, 422, 89, 434, 89, 434, 104, 444, 104, 455, 123, 447, 123, 447,
      146, 470, 175, 355, 175, 355, 120,
    ],
    village: [
      304, 108, 329, 89, 366, 94, 366, 83, 377, 83, 377, 94, 414, 98, 425, 88, 447, 108, 441, 108,
      441, 149, 310, 149, 310, 108,
    ],
    industry: [66, 158, 66, 49, 132, 65, 132, 73, 198, 84, 198, 158],
    city: [525, 139, 525, 69, 519, 69, 546, 48, 596, 48, 612, 61, 602, 61, 602, 139],
  }
  const outline = outlines[scene]
  if (outline) {
    const left = outline[0],
      bottom = Math.max(...outline.filter((_, i) => i % 2))
    for (const x of [580, 1840]) {
      middle.save()
      middle.translate(x, height + 4)
      const size = x === 580 ? 1.15 : 0.85
      middle.scale(size, size)
      middle.translate(-left, -bottom)
      middle.beginPath()
      for (let i = 0; i < outline.length; i += 2) middle.lineTo(outline[i], outline[i + 1])
      middle.clip()
      middle.drawImage(image, 0, 0, 645, 215)
      middle.restore()
    }
  }
  if (scene === 'lake') {
    for (let x = 25; x < 1670; x += 70 + random() * 190) {
      for (let i = 0; i < 25; i++) {
        const start = x + random() * 38
        const h = 10 + random() * 42
        for (let j = 0; j < h; j += 2)
          rect(near, j > h - 7 ? '#ac7844' : '#574137', start + (j * j) / 150, height - j, 2, 2)
      }
    }
  }
  if (scene === 'bridge' || urban) {
    for (let y of [132, 153]) rect(near, '#111b2a', 0, y, 1729, 5)
    rect(near, '#63534a', 0, 132, 1729, 1)
    for (let x = 0; x < 1729; x += 91) rect(near, '#141c28', x, 132, 5, 32)
    if (scene === 'bridge') {
      for (let x = 0; x < 1700; x += 247) {
        for (let y = 0; y < 164; y += 2) {
          rect(near, '#151d2c', x + y * 0.72, y, 12, 2)
          rect(near, '#465066', x + y * 0.72, y, 2, 2)
        }
        rect(near, '#141c29', x, 0, 14, height)
        for (let y = 5; y < 164; y += 15) rect(near, '#465066', x + 3, y, 3, 3)
      }
    }
  } else {
    for (let x = 42; x < 1650; x += 190 + random() * 340) {
      if (scene !== 'lake') pine(near, x, 184, 112 + random() * 84, random)
    }
    if (scene === 'village') {
      rect(near, '#382932', 0, 148, 1729, 5)
      for (let x = 0; x < 1729; x += 13) rect(near, '#211f29', x, 140 + random() * 4, 9, 26)
    }
  }
  if (scene !== 'bridge') {
    for (let x = 0; x < 3167; x += 2) {
      const h = 6 + random() * 9 + Math.sin(x * 0.04) * 3
      rect(track, '#0d1820', x, height - h, 2, h)
      if (random() < 0.46)
        rect(track, scene === 'lake' ? '#80603b' : '#35413b', x, height - h, 2, 4)
    }
  }
  if (scene === 'lake') {
    pine(near, 340, 184, 154, random)
    pine(near, 375, 184, 107, random)
    pine(near, 1240, 184, 175, random)
  }
  if (urban) {
    for (const x of [170, 890, 1410]) {
      rect(near, '#111522', x, 0, 6, height)
      rect(near, '#111522', x + 23, 0, 6, height)
      for (let y = 0; y < height; y += 2)
        rect(near, '#192131', x + 3 + Math.abs((y % 40) - 20), y, 4, 2)
    }
  }
  telegraphLine(track)
  for (const x of [89, 805, 1670, 2450]) {
    rect(track, '#121a24', x, 120, 6, 45)
    rect(track, '#b29d79', x - 2, 119, 10, 13)
    rect(track, '#292431', x - 2, 124, 10, 3)
  }
  return [
    [middle.canvas, 52],
    [near.canvas, 111],
    [track.canvas, 228],
  ]
}

// RGB light on the terrain, scattered light near the skyline, lamp intensity.
// The source panoramas are evening paintings. Lift shadow detail for daylight
// while preserving dark ink outlines and the hue of illuminated windows.
const lighting = {
  dawn: [[1.2, 1.05, 1.12], [118, 57, 36], 0.88],
  morning: [[1.68, 1.7, 1.55], [94, 135, 140], 0.36],
  afternoon: [[1.95, 1.8, 1.48], [127, 163, 155], 0.21],
  sunset: [[1.65, 1.09, 0.92], [207, 83, 23], 0.91],
  twilight: [[1, 0.91, 1.17], [61, 32, 84], 1.04],
  night: [[0.55, 0.63, 0.85], [2, 5, 23], 1.16],
}

function relight(ctx, scene, phase) {
  const [gain, sky, lamp] = lighting[phase]
  const pixels = ctx.getImageData(0, 0, ctx.canvas.width, height)
  const data = pixels.data
  const exposure = scene === 'tunnel' ? 0.23 : 1
  for (let y = 0, i = 0; y < height; y++) {
    const horizon = Math.max(0, 1 - y / 111)
    const reflection = scene === 'lake' && y > 97 ? 0.32 : 0
    for (let x = 0; x < ctx.canvas.width; x++, i += 4) {
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2]
      const light = Math.min(1, Math.max(0, (r - g - 15) / 50)) * Math.min(1, r / 128)
      const haze = (horizon + reflection) * Math.min(1, Math.max(0, (b - 23) / 66))
      for (let c = 0; c < 3; c++) {
        const value = data[i + c]
        const lit = value * (1 + (gain[c] - 1) * (1 - value / 255)) + sky[c] * haze
        data[i + c] = value + exposure * ((lit - value) * (1 - light) + value * (lamp - 1) * light)
      }
    }
  }
  ctx.putImageData(pixels, 0, 0)
}

export function panorama(scene, image, phase = 'dawn') {
  const [x, y, w, h, speed] = panoramas[scene]
  const scale = scene === 'valley' ? [1, 1] : [image.naturalWidth / 645, image.naturalHeight / 215]
  const length = Math.round(
    ((w * height) / h) * (scene === 'lake' ? 1.5 : scene === 'tunnel' ? 1 : 1.13),
  )
  const overlap = scene === 'bridge' ? 8 : 54
  const ctx = strip(length - overlap)
  ctx.drawImage(image, x * scale[0], y * scale[1], w * scale[0], h * scale[1], 0, 0, length, height)
  // Wrap the tail over the head. Cover the join with a landmark where
  // the two ends have different silhouettes.
  for (let i = 0; i < overlap; i++) {
    ctx.globalAlpha = 1 - i / overlap
    ctx.drawImage(
      image,
      (x + (w * (length - overlap + i)) / length) * scale[0],
      y * scale[1],
      (w * scale[0]) / length,
      h * scale[1],
      i,
      0,
      1,
      height,
    )
  }
  ctx.globalAlpha = 1
  if (['city', 'industry', 'tunnel'].includes(scene)) {
    for (let x of [14, 35]) rect(ctx, '#111521', x, 0, 6, height)
    for (let i = 0; i < height; i += 2) rect(ctx, '#171b25', 17 + Math.abs((i % 40) - 20), i, 5, 2)
  } else if (scene === 'bridge') {
    rect(ctx, '#111e30', 0, 0, 13, height)
    rect(ctx, '#49556a', 1, 0, 2, height)
    for (let y = 3; y < height; y += 12) rect(ctx, '#786456', 5, y, 3, 3)
  } else {
    let n = 23
    pine(ctx, 30, 184, 196, () => (n = (n * 16807) % 2147483647) / 2147483647)
  }
  if (scene !== 'valley') relight(ctx, scene, phase)
  // A single source rectangle avoids cracks at fractional offsets. Copy
  // sufficient bleed even for a short panorama spanning several periods.
  const buffer = strip(ctx.canvas.width + width + 1)
  for (let i = 0; i < buffer.canvas.width; i += ctx.canvas.width) buffer.drawImage(ctx.canvas, i, 0)
  return [buffer.canvas, speed, ctx.canvas.width]
}

export function paint(ctx, [tile, speed, period], travel) {
  if (period) {
    const offset = (travel * speed + period * 0.15) % period
    ctx.drawImage(tile, offset, 0, width, height, 0, 0, width, height)
    return
  }
  const start = -((travel * speed + tile.width * 0.15) % tile.width)
  for (let x = start; x < width; x += tile.width) ctx.drawImage(tile, x, 0)
}
