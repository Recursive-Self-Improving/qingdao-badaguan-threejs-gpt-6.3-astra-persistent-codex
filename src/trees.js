import { Builder, TAU, randomSeed, clamp, norm, add, shade, sub, up, radial, tint } from './geometry.js'
import { edge, tangent, pathWidth } from './plan.js'

const gold = [0xffbd18, 0xffd534, 0xf4a914, 0xf6be12, 0xffdb51]
const maple = [0xe36013, 0xff8915, 0xe0440f, 0xf69617, 0xbc3914]
const red = [0xa32614, 0xbf3212, 0xdf4215, 0xaa2f17]
const lime = [0xc4bc24, 0xb5b425, 0x829127, 0xeac436, 0xa5951a]
const forest = [0x4c6823, 0x668039, 0x42612e, 0x788c32]
const pine = [0x274938, 0x3e633e, 0x304e2a, 0x294938, 0x456433]
const seed = (x, z) => Math.floor(x * 4711 + z * 78351 + 2513)
const choice = (r, colors) => colors[Math.floor(r(0, colors.length))]
const bark = 0xb6a094
const shrub = [0x345116, 0x4a6d1b, 0x778326, 0x4f7114, 0x3a6127]
const flower = [0xff9836, 0xffd62a, 0xff945c, 0xfeeee3, 0xfff0cc, 0xc1371d]

function canopy(b, r, center, size, palette, amount, conifer = false, altitude = 1) {
  const phase = r(0, TAU)
  const base = choice(r, palette)
  const cardKind = conifer ? 'needles' : palette === gold ? 'ginkgo' : 'leaf'
  for (let i = 0; i < amount; i++) {
    const t = i * 2.39996 + phase
    const h = r(-0.79, 0.94),
      rad = Math.sqrt(1 - h * h)
    const dir = radial(t, rad, h)
    const scale = size * (conifer ? 0.64 : 0.71) * r(0.68, 1.31)
    const p = add(center, [dir[0], h * (conifer ? 0.32 : 0.77), dir[2]], size * r(0.19, 0.81))
    const roll = r(-0.57, 0.57)
    const right = radial(t + 1.57, scale, scale * roll)
    const top = radial(t, scale * r(0.35, 1.18), scale * (conifer ? r(-0.24, 0.54) : r(0.21, 1.08)))
    const n = norm([dir[0], h + 0.49, dir[2]])
    const color = tint(base, choice(r, palette), r(0.3, 0.84))
    const k = altitude * (0.963 + 0.19 * h) * r(0.79, 1.26)
    const lo = shade(color, k * 0.68),
      hi = shade(color, k * 1.14)
    b.card(cardKind, [lo, lo, hi, hi], p, right, top, n)
  }
}

// Build the trunk and major limbs with taper, asymmetric forks and a root collar.
// The foliage follows each branch tip, making the crown permeable to low sunlight.
function deciduous(world, x, z, H, palette, leanX = 0, leanZ = 0, detail = 1) {
  const b = new Builder(world, '落葉喬木', detail === 2 ? 176 : 135),
    r = randomSeed(seed(x, z))
  const width = H * r(0.024, 0.037),
    reach = H * (palette === gold ? 0.34 : 0.401)
  const root = [x, -0.128, z]
  const point = (t, offset = 0) => [x + leanX * t + offset, H * t, z + leanZ * t]
  const p1 = point(0.175, r(-0.23, 0.23)),
    p2 = point(0.322, r(-0.29, 0.34)),
    p3 = point(0.565, r(-0.59, 0.43)),
    p4 = point(0.803, r(-0.62, 0.65))
  const branch = (a, c, r1, r2, sides = 6) => {
    b.rod('bark', bark, a, c, r1, r2, sides)
    if (r2 > 0.09)
      b.rod(
        'bark',
        bark,
        add(c, norm(sub(a, c)), r2 * 0.75),
        add(c, norm(sub(c, a)), r2 * 0.72),
        r2 * 1.13,
        r2 * 0.84,
        sides,
        true,
      )
  }
  branch(root, p1, width * 1.27, width * 0.91, 9)
  branch(p1, p2, width * 0.91, width * 0.89, 9)
  branch(p2, p3, width * 0.9, width * 0.6, 8)
  branch(p3, p4, width * 0.61, width * 0.18, 6)
  if (detail > 0)
    for (let j = 0; j < 6; j++) {
      const t = (j * TAU) / 6,
        a = add(root, radial(t, width * 0.5, width * 2.9))
      const c = add(root, radial(t, width * r(1.71, 2.77), 0.08))
      b.rod('bark', bark, a, c, width * 0.54, width * 0.19, 5)
    }
  b.block(x, z, width * 1.7, width * 1.7, H * 0.39)
  b.contact(x, 0, z, width * 10, width * 9, 0.95)
  const count = detail === 0 ? 6 : 10
  const offset = r(0, TAU)
  for (let j = 0; j < count; j++) {
    const level = j / count,
      t = offset + 2.4 * j
    const d = reach * (1 - level * 0.41) * r(0.8, 1.17)
    const first = add(p2, sub(p3, p2), level)
    const mid = add(first, radial(t, d * 0.42, r(0.056, 0.179) * H))
    const joint = add(mid, radial(t + r(-0.37, 0.37), d * 0.29, H * r(0.03, 0.121)))
    branch(first, mid, width * r(0.27, 0.53), width * 0.245)
    branch(mid, joint, width * 0.253, width * 0.14, 5)
    for (let k = 0; k < (detail === 0 ? 2 : 3); k++) {
      const side = t + (k - 1) * r(0.63, 1.49)
      const tip = add(joint, radial(side, d * r(0.18, 0.51), H * r(0.011, 0.199)))
      branch(k === 0 ? mid : joint, tip, width * 0.149, width * 0.026, 4)
      const size = H * r(0.105, 0.18)
      const light = clamp(0.877 + (tip[1] / H - 0.49) * 0.63, 0.69, 1.16)
      canopy(b, r, tip, size, palette, detail === 2 ? 19 : detail ? 11 : 6, false, light)
      if (detail === 2)
        for (const s of [-1, 1]) {
          const end = add(tip, radial(side + s * r(0.56, 1.04), size * 0.74, size * r(0.01, 0.87)))
          branch(add(joint, sub(tip, joint), 0.68), end, width * 0.05, width * 0.01, 3)
          canopy(b, r, end, size * 0.48, palette, 4, false, light * 1.13)
        }
    }
  }
  canopy(b, r, p4, H * 0.172, palette, 24)
  b.finish()
  return p2
}

function blackPine(world, x, z, H, lean = 0, slant = 0, detail = true) {
  const b = new Builder(world, '黑松', 160),
    r = randomSeed(seed(x, z))
  const barkColor = 0x93806a
  const width = H * r(0.021, 0.034)
  const bend = r(-1.1, 1.1),
    turn = r(0.05, 6.17)
  const levels = 6
  let base = [x, -0.08, z]
  for (let i = 0; i < levels; i++) {
    const t = (i + 1) / levels
    const p = [x + lean * t + Math.sin(t * 5) * bend, H * t, z + slant * t + Math.sin(t * 7) * 0.51]
    b.rod(
      'bark',
      barkColor,
      base,
      p,
      width * (1.17 - (t - 1 / levels) * 0.97),
      width * (1.15 - t * 0.96),
      8,
      true,
    )
    if (i > 0)
      for (let j = 0; j < 3; j++) {
        const a = turn + (j * TAU) / 3 + i * 1.63 + r(-0.32, 0.32),
          d = H * r(0.22, 0.38) * (1 - 0.5 * t)
        const mid = add(base, radial(a, d * 0.58, H * r(-0.02, 0.08)))
        const tip = add(mid, radial(a + r(-0.41, 0.4), d * 0.47, H * r(0.02, 0.12)))
        b.rod('bark', barkColor, base, mid, width * 0.315, width * 0.18, 5)
        b.rod('bark', barkColor, mid, tip, width * 0.181, width * 0.05, 5)
        for (let k = 0; k < 2; k++) {
          const end = add(tip, radial(a + 1.34, d * (k === 0 ? -0.22 : 0.25), H * r(0.008, 0.04)))
          b.rod('bark', barkColor, mid, end, width * 0.1, width * 0.035, 4)
          canopy(b, r, end, H * r(0.104, 0.168), pine, detail ? 14 : 7, true, 0.77 + t * 0.29)
        }
      }
    base = p
  }
  canopy(b, r, base, H * 0.13, pine, 17, true, 1.2)
  b.contact(x, 0, z, 2.81, 2.81)
  b.block(x, z, width * 1.98, width * 1.98, H * 0.38)
  b.finish()
}

function shrubs(b, r, x, z, size, palette = shrub, amount = 15) {
  const center = [x, size * 0.5, z]
  canopy(b, r, center, size * 0.78, palette, amount, false, 0.94)
  for (let i = 0; i < 4; i++) {
    const t = (i * TAU) / 4
    b.card(
      'tuft',
      choice(r, palette),
      [x + Math.sin(t) * size * 0.48, size * 0.28 - 0.02, z + Math.cos(t) * size * 0.48],
      radial(t + 1.57, size * 0.68),
      [0, size * 0.35, 0],
      radial(t, 1, 0.43),
    )
  }
  b.contact(x, -0.036, z, size * 3.1, size * 3.03, 0.82)
}

function plantedBorder(b, r, x, z, l, w, rotation, blooms = true) {
  b.frame(x, 0, z, rotation, () => {
    for (let i = 0; i < l * 2.15; i++) {
      const s = r(0.38, 0.77)
      shrubs(b, r, r(-w / 2, w / 2), r(-l / 2, l / 2), s, i % 10 === 0 ? red : shrub, 11)
    }
    if (!blooms) return
    for (let i = 0; i < l * 2.3; i++) {
      const x = w * 0.5 + r(0.11, 0.64),
        z = r(-l * 0.5, l * 0.5),
        t = r(0, TAU),
        h = r(0.219, 0.465)
      const c = choice(r, flower)
      b.card('tuft', 0x709130, [x, h - 0.074, z], radial(t + 1.57, h * 1.27), [0, h, 0], up)
      b.card('flower', c, [x, h - 0.015, z], radial(t, h * 1.09), [0, h, 0], up)
      b.card('flower', c, [x, h - 0.015, z], radial(t + 1.94, h * 1.13), [0, h, 0], up)
    }
  })
}

function scatterLeaves(world) {
  const r = randomSeed(39184)
  const leaves = (b, x, y, z, colors, radius) => {
    const a = r(0, TAU)
    const c = shade(choice(r, colors), r(0.77, 1.15))
    b.card(
      'litter',
      c,
      [x, y + r(0.004, 0.012), z],
      radial(a, radius),
      radial(a + Math.PI * 0.5, radius * 1.08, r(0, 0.01)),
      up,
    )
  }
  for (let start = -52; start < 117; start += 23) {
    const b = new Builder(world, '落葉', 49)
    for (let j = 0; j < 1300; j++) {
      const z = start + r(0, 23)
      let x = edge(z) - r(0.5, pathWidth)
      if (j % 4) {
        const d = r() ** 2 * 2.74
        x = j % 3 ? edge(z) - pathWidth + 0.22 + d : edge(z) - 0.453 - d
      }
      const colors = j % 3 ? gold : maple
      leaves(b, x, 0.012, z, colors, r(0.024, 0.077))
    }
    b.finish()
  }
  for (let start = -108; start < -9; start += 25) {
    const b = new Builder(world, '銀杏落葉', 53)
    for (let j = 0; j < 3700; j++) {
      const x = start + r(0, 25),
        k = r() < 0.5 ? 1 : -1
      if (Math.abs(x + 38) < 5) continue
      const d = j % 3 ? 3.08 - r() ** 3 * 2.94 : r(0, 5.04)
      leaves(b, x, d > 3.01 ? 0.131 : 0.025, 44 + d * k, j % 7 ? gold : maple, r(0.031, 0.084))
    }
    b.finish()
  }
}
// Tree pits set into the granite sidewalk and the promenade.
function treeWell(b, x, z, y, r) {
  b.turn(
    'solid',
    0x59462f,
    x,
    z,
    [
      [y - 0.064, r],
      [y + 0.021, r],
    ],
    20,
  )
  b.turn(
    'trim',
    0xc2b7a3,
    x,
    z,
    [
      [y - 0.096, r + 0.09],
      [y + 0.042, r + 0.09],
      [y + 0.06, r + 0.057],
      [y + 0.06, r],
      [y + 0.016, r],
    ],
    20,
    false,
  )
  b.contact(x, y + 0.017, z, r * 3.7, r * 3.7, 0.68)
}

function overhangingBranch(world, trunk) {
  const b = new Builder(world, '海風中的樹枝', 92)
  const r = randomSeed(1477)
  const fork = [4.12, 4.32, 28.6]
  b.rod('bark', bark, trunk, fork, 0.144, 0.103, 8)
  for (const [x, y, z] of [
    [5.83, 5.51, 27.68],
    [6.79, 4.59, 29.9],
    [5.3, 5.52, 25.89],
    [4.59, 5.22, 29.67],
  ]) {
    const next = [x, y, z]
    b.rod('bark', bark, fork, next, 0.092, 0.055, 7)
    for (let j = 0; j < 7; j++) {
      const end = add(next, radial(j * 2.39, r(0.7, 1.3), r(0.07, 1.36)))
      b.rod('bark', bark, next, end, 0.053, 0.019, 5)
      canopy(b, r, end, r(0.64, 1.28), gold, 12)
    }
  }
  b.finish()
}

function garden(world) {
  const r = randomSeed(28429)
  const front = new Builder(world, '花石樓庭院', 107)
  for (let z = -44; z < 33; z += 0.52) {
    if (z < 1.14 || z > 7.93)
      shrubs(front, r, edge(z) - pathWidth - r(1.05, 2), z, r(0.86, 1.53), r() < 0.86 ? shrub : maple)
  }
  plantedBorder(front, r, -5.77, 12.41, 7.11, 1.1, 0.01)
  plantedBorder(front, r, -3.86, -7.46, 12.71, 1, 0.06)
  plantedBorder(front, r, -13.75, 4.87, 8.35, 1.8, -1.09)
  for (const z of [-31, -18, -9, 16.76, 26.67, 35]) {
    const x = edge(z) - pathWidth + 0.84
    front.box('trim', 0xcbb79e, x, 0.131, z, 1.22, 0.31, 2.73, tangent(z))
    front.box('solid', 0x4f402a, x, 0.29, z, 1.067, 0.056, 2.6, tangent(z))
    front.frame(x, 0.306, z, tangent(z), () => {
      for (let i = 0; i < 7; i++) shrubs(front, r, r(-0.27, 0.28), -1 + i * 0.36, r(0.29, 0.446), shrub)
      plantedBorder(front, r, -0.16, 0, 2.42, 0.37, 0)
    })
    front.block(x, z, 1.21, 2.68, 0.47, tangent(z))
  }
  front.finish()
  for (let i = 0; i < 6; i++) {
    const b = new Builder(world, '庭園花木', 95)
    if (i === 0) {
      for (const s of [-1, 1]) {
        plantedBorder(b, r, -58.3 + s * 3.75, 30.18, 13, 1.7, 0.209 + (s === -1 ? Math.PI : 0))
        plantedBorder(b, r, -70.5, 26.8 + s * 5.15, 10.69, 1.17, 1.57)
      }
      plantedBorder(b, r, -46.94, 36.64, 6.78, 1.1, -1.54)
    }
    for (let k = 0; k < 47; k++) {
      const x = r(-94, -12),
        z = -33 + i * 22 + r(0, 22)
      if (Math.abs(x + 38) < 6 || Math.abs(z - 44) < 6) continue
      if (z < 39 && x > -69 && z > -24) continue
      shrubs(b, r, x, z, r(0.58, 2.31), r() < 0.91 ? shrub : red)
    }
    b.finish()
  }
}

export function trees(world) {
  const r = randomSeed(25514)
  const pits = new Builder(world, '樹池', 76)
  treeWell(pits, 2.96, 29.42, 0.01, 0.54)
  // Trees providing the foreground of the waterfront walk.
  deciduous(world, -10.79, 22.53, 12.4, gold, -0.64, 0.29, 2)
  deciduous(world, -14.23, 16.9, 10.43, maple, 0.11, 0.73, 2)
  deciduous(world, -16.3, 11.12, 7.16, red, 0.01, 0.46, 2)
  deciduous(world, -2.14, -7.9, 8.84, maple, 1.25, 1.1, 2)
  deciduous(world, -4.04, -13.31, 9.81, gold, 2.31, -0.23, 2)
  deciduous(world, -5.57, 34.06, 12.59, gold, 0.29, -0.45, 2)
  const trunk = deciduous(world, 2.96, 29.42, 11.23, gold, -0.92, -2.62, 1)
  blackPine(world, -2.52, -16.73, 11.21, 1.78, -0.31)
  blackPine(world, 1.64, -29.17, 8.23, -1.11, 0.61)
  blackPine(world, -18.1, 7.44, 10.36, 0.1, -0.6)
  blackPine(world, -9.17, 7.6, 4.56, 0.63, 0.49)
  blackPine(world, -7.35, -4.29, 5.48, 1.37, 0.09)
  for (let i = 0; i < 12; i++) {
    for (let s of [-1, 1]) {
      const x = -12.3 - i * 7.9 + s * 0.7
      if (Math.abs(x + 38) < 5 || (s === -1 && Math.abs(x + 56) < 4)) continue
      treeWell(pits, x, 44 + 3.69 * s, 0.113, 0.586)
      deciduous(
        world,
        x,
        44 + 3.69 * s,
        r(9.4, 13.13),
        i % 4 === 0 ? lime : gold,
        r(-0.66, 0.47),
        -s * 1.56,
        1,
      )
    }
  }
  for (let i = 0; i < 12; i++) {
    const z = -39 + 10.71 * i
    if (Math.abs(z - 44) > 5)
      deciduous(world, -34.2, z, r(8.7, 13.82), i % 3 === 0 ? maple : lime, r(-0.72, 0.72), 0.44, 1)
  }
  for (const [x, z, h] of [
    [-67.48, 25.1, 10.7],
    [-48, 22, 10.2],
    [-46.1, 11, 9.3],
    [-72.8, 5.11, 13.2],
    [-65.93, 34.92, 9.3],
  ]) {
    blackPine(world, x, z, h, r(-2, 2), 1.28)
  }
  for (let j = 0; j < 9; j++) {
    const z = 53 + 7.61 * j,
      x = edge(z) - 9.8
    if (j % 2) blackPine(world, x, z, r(7, 11.32), r(-0.47, 2.74), -0.54)
    else deciduous(world, x, z, r(8.64, 13.21), choice(r, [gold, maple, forest]), 0.66, 0.24, 1)
  }
  pits.finish()
  for (let j = 0; j < 57; j++) {
    const x = r(-108, -9),
      z = r(-52, 106)
    if (Math.abs(x + 38) < 6.5 || Math.abs(z - 44) < 7) continue
    if (x > -71 && z > -20 && z < 39) continue
    if (x > edge(z) - 9.1) continue
    const height = r(6.7, 13.1),
      palette = choice(r, [forest, lime, maple, gold])
    // Keep tree trunks clear of roofs, garden walls and existing plantings.
    const overlaps = world.obstacles.some((o) => {
      const dx = x - o.x,
        dz = z - o.z,
        space = o.top > 6 ? 1.66 : 1.04
      return Math.abs(dx * o.c - dz * o.s) < o.w + space && Math.abs(dx * o.s + dz * o.c) < o.d + space
    })
    if (!overlaps) deciduous(world, x, z, height, palette, 0.6, 0.69, 0)
  }
  // Detailed trees bridge the usable streets and the low-cost skyline.
  const border = randomSeed(6925)
  for (const z of [-62, -55, -46, 117, 127, 137]) {
    const x = edge(z) - 10.85
    blackPine(world, x, z, border(7.5, 12), border(0.42, 1.64), -0.74, false)
  }
  for (const z of [-61, -54, -46, 88, 97, 106, 115]) {
    deciduous(world, -34.17, z, border(9, 12.4), z % 2 ? lime : maple, 0.74, 0.19, 0)
    blackPine(world, -44.3, z + 1, border(8, 10.7), 0.76, 0.49, false)
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = 44 + sign * (7.04 + i * 6.92)
      deciduous(
        world,
        -104.5 + border(-1.28, 1.28),
        z,
        border(8.9, 12.9),
        i % 2 ? lime : maple,
        -0.36,
        0.74,
        0,
      )
    }
  }
  for (const z of [-58, 117])
    for (const x of [-93, -82, -70, -49, -25, -14]) {
      if (x > edge(z) - 13 || (z > 90 && Math.abs(x + 74) < 8)) continue
      blackPine(world, x, z, border(7.2, 12.6), 0.32, 0.29, false)
    }
  // Hide the transition to distant silhouettes at the two turns of the bay.
  for (const [low, high] of [
    [-84, -58],
    [111, 154],
  ]) {
    const verge = new Builder(world, '濱海灌木', 109)
    for (let z = low; z < high; z += 7.8) {
      const x = edge(z) - border(16.1, 19.7)
      deciduous(
        world,
        x,
        z,
        border(8.7, 12.85),
        choice(border, [lime, maple, forest, red]),
        border(-0.64, 0.85),
        0.36,
        0,
      )
      blackPine(world, x - border(5.1, 8.2), z + 2.42, border(7.7, 12.6), 0.74, -0.62, false)
    }
    for (let z = low; z < high; z += border(0.77, 1.66)) {
      const x = edge(z)
      shrubs(verge, border, x - border(10.3, 14.4), z, border(0.92, 2.38), border() < 0.19 ? red : shrub, 12)
      shrubs(verge, border, x - border(18.6, 22.7), z, border(1.48, 3.54), shrub, 10)
    }
    verge.finish()
  }
  overhangingBranch(world, trunk)
  garden(world)
  scatterLeaves(world)
}
