import { hashSeed, pointOnTrack } from './world'

const WIDTH = 500
const HEIGHT = 210

function random(seed) {
  let state = seed || 1
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function atlasTrack(points) {
  let track = points
  for (let pass = 0; pass < 3; pass++) {
    const next = [track[0]]
    for (let index = 0; index < track.length - 1; index++) {
      const [ax, ay] = track[index]
      const [bx, by] = track[index + 1]
      next.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25])
      next.push([ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75])
    }
    next.push(track.at(-1))
    track = next
  }
  return track
}

function path(ctx, points, width, color) {
  ctx.beginPath()
  ctx.moveTo(points[0][0], points[0][1])
  for (const point of points.slice(1)) ctx.lineTo(point[0], point[1])
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.lineWidth = width
  ctx.strokeStyle = color
  ctx.stroke()
}

function tree(ctx, x, y, rand) {
  const height = 5 + Math.floor(rand() * 5)
  ctx.fillStyle = '#101f29'
  ctx.fillRect(x, y + height - 2, 2, 4)
  ctx.fillStyle = rand() > 0.5 ? '#315d56' : '#254b4c'
  ctx.fillRect(x - 3, y + 3, 8, 3)
  ctx.fillRect(x - 2, y, 6, 4)
  ctx.fillStyle = '#5a7668'
  ctx.fillRect(x, y + 1, 2, 2)
}

function building(ctx, x, y, size, color) {
  ctx.fillStyle = '#14232d'
  ctx.fillRect(x - 2, y - 2, size + 4, size + 5)
  ctx.fillStyle = color
  ctx.fillRect(x, y, size, size)
  ctx.fillStyle = '#b98e69'
  ctx.fillRect(x + 2, y + 3, 2, 2)
  ctx.fillRect(x + size - 4, y + 3, 2, 2)
  ctx.fillStyle = '#614638'
  ctx.fillRect(x - 3, y - 4, size + 6, 3)
}

function terrain(ctx, region, seed) {
  const rand = random(hashSeed(`${seed}:${region.id}`))
  const { id } = region
  const urban = id === 'city' || id === 'industry'
  const rocky = id === 'mountain' || id === 'tunnel'
  const fill = (color, x, y, w, h) => {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  const ground = urban
    ? ['#46515a', '#48535c', '#50575c']
    : rocky
      ? ['#757a72', '#666f70', '#626966']
      : ['#52694b', '#526446', '#5a714e']
  for (let y = 0; y < HEIGHT; y += 5)
    for (let x = 0; x < WIDTH; x += 5) {
      fill(ground[Math.floor(rand() * 3)], x, y, 5, 5)
      if (rand() > 0.83) fill('#dfd0a342', x + 1, y + 2, 3, 1)
    }
  if (urban) {
    const block = id === 'industry' ? 94 : 52
    for (let x = -8; x < WIDTH; x += block) {
      fill('#252f38', x, 0, 6, HEIGHT)
      for (let y = 0; y < HEIGHT; y += 46) {
        fill('#202c38', x, y, block, 5)
        if (id === 'industry') {
          if (y === 92 || y === 138 || rand() < 0.28) {
            for (let k = 0; k < 5; k++) {
              const left = x + 10 + k * 15
              fill('#242b32', left, y + 9, 12, 29)
              fill(['#606c70', '#844d33', '#315361'][Math.floor(rand() * 3)], left, y + 8, 10, 26)
              for (let j = 0; j < 5; j++) fill('#ffffff24', left, y + 10 + j * 5, 10, 1)
            }
            continue
          }
          fill('#282832', x + 13, y + 12, 64, 31)
          for (let j = 0; j < 3; j++) {
            fill('#9a6045', x + 12 + j * 20, y + 9, 19, 28)
            fill('#d19666', x + 12 + j * 20, y + 9, 5, 28)
          }
          if (rand() > 0.35) {
            fill('#25262d', x + 57, y - 8, 8, 29)
            for (let k = 0; k < 3; k++) fill('#d0a076', x + 57, y - 6 + k * 9, 8, 3)
          }
        } else {
          for (let j = 0; j < 2; j++) {
            const h = 9 + Math.floor(rand() * 21)
            const a = x + 11 + j * 20
            fill('#1a2536', a + 3, y + 35 - h, 16, h + 5)
            fill('#354357', a, y + 32 - h, 16, h)
            fill('#a0a4a1', a, y + 30 - h, 16, 4)
            for (let k = 0; k < h - 5; k += 5)
              for (let l = 0; l <= 9; l += 5)
                fill(rand() > 0.4 ? '#ffc46e' : '#71879b', a + 2 + l, y + 36 - h + k, 3, 2)
          }
        }
      }
    }
    if (id === 'industry')
      for (const y of [147, 157, 167])
        path(
          ctx,
          [
            [32, 109],
            [134, y],
            [395, y],
            [465, 109],
          ],
          3,
          '#241f28',
        )
    return
  }
  if (id === 'village') {
    for (let x = 10; x < 480; x += 68)
      for (let y = 5; y < HEIGHT; y += 54) {
        fill(rand() > 0.5 ? '#b29251' : '#73814d', x, y, 62, 48)
        for (let j = 0; j < 42; j += 5) fill('#503c304d', x, y + j, 62, 2)
        building(ctx, x + 8 + Math.floor(rand() * 29), y + 14, 13, '#daab72')
      }
    path(
      ctx,
      [
        [0, 66],
        [160, 66],
        [230, 148],
        [500, 148],
      ],
      5,
      '#ddc28b',
    )
  }
  if (rocky) {
    for (let x = 0; x < 520; x += 34)
      for (const edge of [0, 1]) {
        const size = 22 + Math.floor(rand() * 18)
        const base = edge ? 220 : 60 + Math.floor(rand() * 14)
        for (let row = 0; row < size; row += 2) {
          const y = base - size * 2 + row * 2
          fill(row < size * 0.28 ? '#fbedd7' : '#a3aba2', x - row, y, row + 1, 4)
          fill(row < size * 0.23 ? '#b8d4d7' : '#475867', x, y, row + 1, 4)
        }
      }
  }
  const water = (x, y) => {
    if (id === 'lake')
      return (
        Math.hypot((x - 232) / 198, (y - 12) / 96) +
          0.04 * Math.sin(x / 17) +
          0.04 * Math.cos(y / 9) <
        1
      )
    if (id === 'bridge')
      return Math.abs(x - 245 - 30 * Math.sin(y / 31)) < 61 + 8 * Math.cos(y / 11)
    if (id === 'forest') return Math.abs(x - 316 - 42 * Math.sin(y / 49)) < 9
    return false
  }
  for (let y = 0; y < HEIGHT; y += 3)
    for (let x = 0; x < WIDTH; x += 4) {
      if (!water(x, y)) continue
      const beach = !water(x - 6, y) || !water(x + 6, y) || !water(x, y + 6)
      fill(beach ? '#b8a375' : '#265975', x, y, 4, 3)
      if (!beach && rand() > 0.91) fill('#80acc0', x, y, 4, 1)
    }
  const count = id === 'forest' ? 610 : rocky ? 80 : id === 'village' ? 50 : 240
  for (let i = 0; i < count; i++) {
    const x = Math.floor(rand() * WIDTH),
      y = Math.floor(rand() * HEIGHT)
    if (!water(x, y + 4)) tree(ctx, x, y, rand)
  }
  if (id === 'forest') for (const x of [117, 137, 391]) building(ctx, x, 58, 12, '#bc8259')
  if (id === 'lake') {
    for (const x of [150, 177, 349]) fill('#785035', x, 73, 5, 40)
    for (const x of [107, 205, 318]) {
      fill('#d0b184', x, 55, 11, 3)
      fill('#efe6c2', x + 5, 46, 2, 9)
      fill('#fff2d6', x + 1, 50, 4, 4)
    }
  }
}

function trackLength(points) {
  return points.slice(1).reduce((sum, point, index) => {
    const before = points[index]
    return sum + Math.hypot(point[0] - before[0], point[1] - before[1])
  }, 0)
}

function railway(ctx, points, fraction, region) {
  const pixels = points.map(([x, y]) => [x / 2, y / 2])
  path(ctx, pixels, 14, '#18252b')
  path(ctx, pixels, 11, '#755e4c')
  path(ctx, pixels, 8, '#a0785d')
  const total = trackLength(pixels)
  for (let distance = 0; distance <= total; distance += 7) {
    const [x, y] = pointOnTrack(pixels, distance / total)
    const [aheadX, aheadY] = pointOnTrack(pixels, Math.min(1, (distance + 1) / total))
    const angle = Math.atan2(aheadY - y, aheadX - x) + Math.PI / 2
    const dx = Math.cos(angle) * 6
    const dy = Math.sin(angle) * 6
    path(
      ctx,
      [
        [x - dx, y - dy],
        [x + dx, y + dy],
      ],
      2,
      '#322b2b',
    )
  }
  for (const offset of [-2.6, 2.6]) {
    const shifted = pixels.map((point, index) => {
      const previous = pixels[Math.max(0, index - 1)]
      const next = pixels[Math.min(pixels.length - 1, index + 1)]
      const length = Math.hypot(next[0] - previous[0], next[1] - previous[1]) || 1
      return [
        point[0] - ((next[1] - previous[1]) / length) * offset,
        point[1] + ((next[0] - previous[0]) / length) * offset,
      ]
    })
    path(ctx, shifted, 1.5, '#d1c6a1')
  }
  const traveled = [pixels[0]]
  let covered = 0
  for (let index = 1; index < pixels.length; index++) {
    covered += Math.hypot(
      pixels[index][0] - pixels[index - 1][0],
      pixels[index][1] - pixels[index - 1][1],
    )
    if (covered > total * fraction) break
    traveled.push(pixels[index])
  }
  traveled.push(pointOnTrack(pixels, fraction))
  if (traveled.length > 1) path(ctx, traveled, 2, '#edbf76')
  if (region.id === 'bridge') {
    for (let i = 0; i <= 12; i++) {
      const [x, y] = pointOnTrack(pixels, 0.3 + i * 0.031)
      ctx.fillStyle = '#342930'
      ctx.fillRect(x - 2, y - 12, 5, 27)
      ctx.fillStyle = '#b9875d'
      ctx.fillRect(x - 1, y - 11, 2, 24)
    }
    for (const dy of [-10, 10])
      path(
        ctx,
        pixels.filter(([x]) => x > 145 && x < 335).map(([x, y]) => [x, y + dy]),
        3,
        '#c6996b',
      )
    path(ctx, pixels, 4, '#6f5546')
    path(ctx, traveled, 2, '#edbf76')
  }
  if (region.id === 'tunnel') {
    const bore = pixels.filter(([x]) => x > 117 && x < 379)
    path(ctx, bore, 27, '#393b40')
    path(ctx, bore, 18, '#151a26')
    for (const [x, y] of [bore[0], bore.at(-1)]) {
      ctx.fillStyle = '#b8a17a'
      ctx.fillRect(x - 6, y - 16, 12, 32)
      ctx.fillStyle = '#101725'
      ctx.fillRect(x - 4, y - 10, 8, 20)
    }
    path(ctx, bore, 2, '#908675')
    path(ctx, traveled, 2, '#edbf76')
  }
  for (const fraction of [0.1, 0.88]) {
    const [x, y] = pointOnTrack(pixels, fraction)
    ctx.fillStyle = '#263844'
    ctx.fillRect(x - 12, y - 15, 24, 5)
    ctx.fillStyle = '#d4a876'
    ctx.fillRect(x - 10, y - 14, 20, 2)
    ctx.fillStyle = '#14242b'
    ctx.fillRect(x + 14, y - 17, 2, 15)
    ctx.fillStyle = '#dbad68'
    ctx.fillRect(x + 13, y - 17, 4, 4)
  }
}

export function drawAtlasMap(canvas, region, seed, fraction, palette) {
  if (!canvas || !region) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  canvas.width = WIDTH
  canvas.height = HEIGHT
  ctx.imageSmoothingEnabled = false
  terrain(ctx, region, seed)
  if (palette) {
    ctx.fillStyle = palette.skyBottom + '46'
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    ctx.fillStyle = 'rgba(5,13,36,' + palette.stars * 0.56 + ')'
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
  }
  railway(ctx, atlasTrack(region.points), fraction, region)
  ctx.fillStyle = '#d0ac75'
  for (let x = 0; x < WIDTH; x += 25) {
    ctx.fillRect(x, 0, 1, 3)
    ctx.fillRect(x, HEIGHT - 3, 1, 3)
  }
}
