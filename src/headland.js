import { TAU, randomSeed, clamp, shade, mix, tint, smooth } from './geometry.js'
import { seaLevel } from './plan.js'

const spacing = 7

// Match the exact diagonal used by Builder.face. The crest curves in plan,
// so the origin of the downslope coordinate also varies between columns.
export function bankPoint(rows, u, v) {
  const x = rows[0][0][0]
  const step = rows[1][0][0] - x
  const i = clamp((u - x) / step, 0, rows.length - 1)
  const left = Math.min(rows.length - 2, Math.floor(i))
  const a = rows[left],
    b = rows[left + 1]
  const t = i - left
  const start = mix(a[0][2], b[0][2], t)
  const j = clamp((v - start) / spacing, 0, a.length - 1)
  const low = Math.min(a.length - 2, Math.floor(j))
  const s = j - low
  const h =
    s + t <= 1
      ? a[low][1] * (1 - s - t) + b[low][1] * t + a[low + 1][1] * s
      : b[low + 1][1] * (s + t - 1) + a[low + 1][1] * (1 - t) + b[low][1] * (1 - s)
  return [x + i * step, h, start + j * spacing]
}

function slope(b, r, radius) {
  const rows = []
  const tone = ([x, y, z]) => {
    const stone = smooth(seaLevel + 0.22, seaLevel + 2.42, y + Math.sin(x * 0.45 + z * 0.13) * 0.38)
    const variation = 0.88 + 0.12 * Math.cos(x * 0.17 + z * 0.39) + 0.11 * Math.sin(x * 0.69 - z * 0.41)
    const greenery = tint(0x41593c, 0x646e47, 0.5 + 0.5 * Math.sin(x * 0.33 + z * 0.11))
    return shade(tint(0x986c5b, greenery, stone), variation)
  }
  for (let i = 0; i <= 120; i++) {
    const u = (i / 60 - 1) * radius
    const peak =
      (11.74 + Math.cos(u * 0.088) * 1.48 + Math.sin(u * 0.127) * 1.27 + Math.cos(u * 0.027) * 2.6) *
      (1 - (u / radius) ** 2)
    const row = [],
      previous = rows.at(-1)
    for (let j = 0; j <= 7; j++) {
      const v = j * spacing + Math.sin(u * 0.062) * 5
      const h = seaLevel - 0.06 + peak - v * 0.278 + r(-0.63, 0.63)
      // Taper both ends of the cape and close its seaward skirt below the swash.
      const y = j === 7 ? seaLevel - 1.6 : Math.min(h, seaLevel - 0.53 + (radius - Math.abs(u)) * 0.38)
      row.push([u, y, v])
      if (!previous || !j) continue
      const face = [previous[j], row[j], row[j - 1], previous[j - 1]]
      const coast = face.some((p) => p[1] < seaLevel + 1.24)
      b.face(
        coast ? 'cliff' : 'brush',
        face.map(tone),
        face,
        face.map(([x, y, z]) => [x, z * 0.87 - y * 0.46]),
        [0.08, 0.74, 0.36],
      )
    }
    rows.push(row)
  }
  return rows
}

function rockyFringe(b, rows, radius) {
  const r = randomSeed(radius * 8117)
  for (let u = -radius + 0.5; u < radius; u += r(1.05, 3.8)) {
    const [, peak, start] = bankPoint(rows, u, -10)
    if (peak < seaLevel + 0.25) continue
    // Find the contact between this slope and the mean waterline.
    let a = start,
      c = start + spacing * 7
    for (let i = 0; i < 8; i++) {
      const mid = (a + c) * 0.5
      if (bankPoint(rows, u, mid)[1] > seaLevel) a = mid
      else c = mid
    }
    const size = r(0.62, 2.52)
    const count = r() > 0.68 ? 2 : 1
    for (let i = 0; i < count; i++) {
      const s = size * (i ? r(0.35, 0.76) : 1)
      const height = r(0.34, 0.81) * s
      b.turn(
        'cliff',
        shade(0x886354, r(0.73, 1.3)),
        u + i * s * 0.78,
        a + r(-1.3, 1.48) + i * size,
        [
          [seaLevel - 0.64, s * 1.3],
          [seaLevel + 0.09, s],
          [seaLevel + height, s * r(0.18, 0.73)],
        ],
        5,
        true,
        r(0, TAU),
        true,
      )
    }
    const [x, y, z] = bankPoint(rows, u, a - r(1.6, 6.35))
    if (y < seaLevel + 0.41) continue
    const k = r(0.7, 1.56)
    const color = shade(0x596331, r(0.77, 1.29))
    b.card(
      'grove',
      [shade(color, 0.39), shade(color, 0.59), shade(color, 1.45), color],
      [x, y + k * 0.21, z],
      [k * r(1.2, 2), 0, r(-0.85, 0.85)],
      [0, k, 0],
      [0.16, 0.83, 0.37],
    )
  }
}

function villa(b, r, u, h, v) {
  const w = r(3.21, 6.69)
  b.box('far', shade(0xffe6c1, r(0.84, 1.14)), u, h + 1.4, v, w, 6.45, w * 0.72)
  b.turn(
    'far',
    shade(0xc15c34, r(0.81, 1.14)),
    u,
    v,
    [
      [h + 4.41, w * 0.8],
      [h + 6.84, 0.17],
    ],
    4,
    true,
    Math.PI * 0.25,
    true,
  )
  for (const j of [-1, 0, 1]) {
    const x = u + j * w * 0.29,
      z = v + w * 0.366
    b.face('farWindow', 0x375364, [
      [x - 0.36, h + 2.42, z],
      [x + 0.36, h + 2.42, z],
      [x + 0.36, h + 3.86, z],
      [x - 0.36, h + 3.86, z],
    ])
  }
  b.box('far', 0xc58a72, u - w * 0.28, h + 5.88, v, 0.54, 1.44, 0.78)
}

export function headland(b, radius, coastal, seed) {
  const terrain = randomSeed(seed)
  const rows = slope(b, terrain, radius)
  if (coastal) rockyFringe(b, rows, radius)
  const r = randomSeed(seed + 253)
  const crowns = [0x476d50, 0x517661, 0x406040, 0x62743f, 0x696b3e, 0x816132, 0x96422a, 0xac7025]
  for (let j = 0; j < 545; j++) {
    const [u, h, v] = bankPoint(rows, r(-radius, radius), r(-1, 32))
    if (h < seaLevel + 1.24) continue
    const k = r(1.92, 4.52) * mix(0.68, 1, smooth(-1.4, 1.84, h))
    const color = shade(crowns[Math.floor(r(0, j % 4 ? 5 : 8))], r(0.81, 1.37))
    b.card(
      'grove',
      [shade(color, 0.47), shade(color, 0.59), shade(color, 1.42), color],
      [u, h + k * 0.69, v],
      [k * r(0.87, 1.4), 0, r(-1.3, 1.3)],
      [0, k, 0],
      [0.2, 0.7, 0.51],
    )
    if (j % 10 === 0 && h > 1.3) villa(b, r, u, h, v)
  }
  const bank = randomSeed(9272 + seed * 7)
  for (let j = 0; j < 366; j++) {
    const [u, h, v] = bankPoint(rows, bank(-radius, radius), bank(9, 43))
    if (h < seaLevel + 0.59) continue
    const k = bank(0.89, 2.48)
    const c = shade(j % 6 ? 0x495936 : 0x896036, bank(0.67, 1.35))
    b.card(
      'grove',
      [shade(c, 0.61), shade(c, 0.47), shade(c, 1.37), c],
      [u, h + k * 0.18, v],
      [k * bank(1.12, 2.05), 0, bank(-0.6, 0.6)],
      [0, k, 0],
      [0.18, 0.79, 0.41],
    )
  }
}
