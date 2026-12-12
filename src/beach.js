import { Builder, randomSeed, TAU, shade, clamp } from './geometry.js'
import { edge, pier, onPier, pierTop, seaLevel, terrainY, tideLine } from './plan.js'

// The low granite arches are part of the retaining wall under the promenade.
// Recessed, shaded faces and raised stones give the openings depth from the side.
function arcades(b) {
  const count = 13,
    length = (119 - 73.4) / count
  for (let i = 0; i < count; i++) {
    const z = 73.4 + i * length
    const a = edge(z),
      c = edge(z + length)
    const w = Math.hypot(length, c - a),
      r = w * 0.405
    b.frame((a + c) / 2, 0, z + length / 2, Math.PI * 0.5 + Math.atan((c - a) / length), () => {
      b.box('wall', 0xb7aa9e, 0, -1.45, 0.063, w + 0.04, 2.88, 0.27)
      b.box('trim', 0xcfc5b2, 0, -0.077, 0.21, w + 0.11, 0.23, 0.36)
      b.box('mosaic', 0x584f45, 0, -1.72, 0.217, r * 2, 1.52, 0.055)
      const steps = 13
      const arc = (t, extra, z) => [Math.cos(t) * (r + extra), -0.96 + Math.sin(t) * (0.58 + extra), z]
      for (let j = 0; j < steps; j++) {
        const s = (j * Math.PI) / steps,
          t = ((j + 1) * Math.PI) / steps
        b.face('solid', 0x3e3a32, [[0, -0.958, 0.254], arc(s, 0, 0.254), arc(t, 0, 0.254)])
        b.face('trim', 0x817367, [arc(s, 0, 0.248), arc(t, 0, 0.248), arc(t, 0, 0.394), arc(s, 0, 0.394)])
        b.face('trim', shade(0xdac6af, j % 3 === 0 ? 0.87 : 1), [
          arc(s, 0, 0.394),
          arc(s, 0.206, 0.394),
          arc(t, 0.206, 0.394),
          arc(t, 0, 0.394),
        ])
      }
      for (const sign of [-1, 1]) {
        b.box('trim', 0xc1b3a5, sign * (r + 0.09), -1.6, 0.3, 0.21, 1.3, 0.19)
        b.box('trim', 0xebddc9, sign * (r + 0.09), -0.97, 0.328, 0.315, 0.112, 0.245)
      }
    })
  }
}

// The pier, steps, pilings, chart and collision surface use a shared centreline.
function jetty(b, foam) {
  const r = randomSeed(630)
  const { length: L, half: w } = pier
  b.frame(pier.x, 0, pier.z, pier.a, () => {
    const deck = (u, v) => [u, pierTop(u), v]
    b.face(
      'granite',
      0xfbf0db,
      [deck(0, w), deck(L, w), deck(L, -w), deck(0, -w)],
      [
        [0, 0],
        [L, 0],
        [L, w * 2],
        [0, w * 2],
      ],
    )
    for (const sign of [-1, 1]) {
      const z = sign * w
      const stones = 24
      for (let j = 0; j < stones; j++) {
        const u = (L * j) / stones,
          v = (L * (j + 1)) / stones
        const base = (u, y) => [u, -3.69, y]
        const q = [deck(u, z), deck(v, z), base(v, z + sign * 0.94), base(u, z + sign * 0.94)]
        const uv = [
          [0, 1.9],
          [v - u, 1.9],
          [v - u, 0],
          [0, 0],
        ]
        b.face('granite', shade(0xbcb7aa, r(0.83, 1.08)), sign === 1 ? q.reverse() : q, uv)
        const x = (u + v) / 2
        b.box('trim', shade(0xc3b9ab, r(0.82, 1.03)), x, pierTop(x) - 0.046, z, 0.98 * (v - u), 0.15, 0.22)
      }
    }
    for (const u of [0, L]) {
      const q = [deck(u, -w), deck(u, w), [u, -3.69, w + 0.94], [u, -3.69, -w - 0.94]]
      b.face('granite', 0xbbb5a5, u === L ? q : q.reverse(), [
        [0, 2],
        [3, 2],
        [3, 0],
        [0, 0],
      ])
    }
    for (let i = 0; i < 4; i++) {
      const y = pierTop(5.3) - 0.19 * (i + 1)
      for (const sign of [-1, 1])
        b.box('trim', 0xd3c0ac, 5.3, y - 0.31, sign * (w + 0.15 + 0.36 * i), 8.2, 0.62, 0.38)
    }
    // A row of weathered blocks protects the side facing open water.
    for (let j = 0; j < 41; j++) {
      const u = 2.36 + 1.23 * j,
        h = r(0.32, 0.43)
      b.box('granite', shade(0xbbb3a8, r(0.8, 1.08)), u, pierTop(u) + h * 0.45, -w + 0.15, 0.66, h, 0.397)
    }
    const iron = 0x46514f
    for (let j = 0; j <= 5; j++) {
      const u = 1.5 + 1.5 * j
      b.box('patina', iron, u, pierTop(u) + 0.437, -w + 0.18, 0.076, 0.95, 0.076)
    }
    for (const y of [0.48, 0.93])
      b.rod(
        'patina',
        iron,
        [1.44, pierTop(1.44) + y, -w + 0.18],
        [9.05, pierTop(9.05) + y, -w + 0.18],
        0.043,
        0.043,
        7,
        true,
      )
  })
  const [x, z] = onPier(L, 0)
  for (let j = 1; j <= 23; j++) {
    const t = j / 23,
      u = x + 4.4 * Math.sin(t * 3.14159) - 15 * t,
      v = z + 53 * t
    const y = seaLevel + r(0.59, 0.98)
    b.turn(
      'granite',
      shade(0x797066, r(0.79, 1.16)),
      u,
      v,
      [
        [-3.61, 0.21],
        [y - 0.046, 0.163],
        [y, 0.135],
      ],
      8,
    )
    foam(u, v, 0.64)
  }
  for (let u = 11; u <= L + 0.4; u += 0.4)
    for (const side of [-1, 1]) foam(...onPier(u, side * (w + 0.59)), r(0.36, 0.88))
}

function strand(world) {
  const b = new Builder(world, '潮線與腳印', 64),
    r = randomSeed(8642)
  const stone = [0xafa197, 0x6a5546, 0xc0ad9a, 0x996c49, 0x53463f, 0xe7d6b7]
  // Shells, pebbles and thin tangles of wrack follow a broken high-tide line.
  for (let i = 0; i < 81; i++) {
    const z = r(63, 112),
      x = tideLine(z) - 3.38 + Math.sin(z * 0.63) * 0.54 + r(-2, 1.3)
    const count = Math.floor(r(1, 13))
    for (let j = 0; j < count; j++) {
      const u = x + r(-0.55, 0.55),
        v = z + r(-1.3, 1.3)
      const w = r(0.009, 0.058),
        h = r(0.27, 0.69) * w,
        y = terrainY(u, v)
      b.turn(
        'solid',
        stone[Math.floor(r(0, stone.length))],
        u,
        v,
        [
          [y - w * 0.61, w * 0.78],
          [y + 0.008, w],
          [y + h, w * 0.47],
        ],
        5,
        true,
        r(0, TAU),
      )
    }
    if (i % 3 === 0) {
      let u = x,
        v = z
      for (let j = 0; j < 7; j++) {
        const a = u + r(-0.04, 0.083),
          h = v + r(0.03, 0.13)
        b.rod(
          'solid',
          0x594328,
          [u, terrainY(u, v) + 0.013, v],
          [a, terrainY(a, h) + 0.008, h],
          0.009,
          0.013,
          4,
        )
        u = a
        v = h
      }
    }
  }
  // Alternate a left and right tread, projected onto the slope of the wet sand.
  for (const trail of [0, 1]) {
    const path = (z) => tideLine(z) - (trail ? 6.7 : 2.67) + Math.sin(z * 0.34 + trail) * 1.12
    for (let i = 0; i < 68; i++) {
      const foot = (i % 2 ? 1 : -1) * (trail ? 1 : -1),
        z = 65 + i * 0.62 + r(-0.035, 0.035)
      const x = path(z) + foot * r(0.086, 0.145)
      const heading =
        Math.atan((path(z - 0.2) - path(z + 0.2)) * 2.5) + foot * r(-0.06, 0.14) + (trail ? Math.PI : 0)
      const a = Math.sin(heading),
        c = Math.cos(heading)
      const depth = r(0.14, 0.41) * clamp(Math.sin(i * 0.107 + trail * 3) * 0.51 + 0.7)
      const scale = r(0.84, 1.07)
      const points = [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ].map(([u, v]) => {
        const X = x + (u * c * 0.089 - v * a * 0.174) * scale,
          Z = z + (v * c * 0.174 + u * a * 0.089) * scale
        return [X, terrainY(X, Z) + 0.012, Z]
      })
      b.face('track', [depth, foot, 0], points, undefined, [0, 1, 0])
    }
  }
  b.finish()
}

export function beachDetails(world, foam) {
  const b = new Builder(world, '太平灣石堤')
  arcades(b)
  jetty(b, foam)
  b.finish()
  strand(world)
}
