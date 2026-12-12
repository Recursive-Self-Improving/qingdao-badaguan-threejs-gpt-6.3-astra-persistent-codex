import { Builder, TAU, mix } from './geometry.js'
import { edge, tangent, pathWidth } from './plan.js'
import { signUV } from './textures.js'

const metal = 0x4c4942,
  brass = 0xbb965d,
  iron = 0x303636,
  trim = 0xe6d7c3
const pi = Math.PI

function lamp(b, x, y, z, height = 3.62) {
  b.frame(x, y, z, pi * 0.21, () => {
    if (height > 2)
      b.turn(
        'patina',
        metal,
        0,
        0,
        [
          [0, 0.203],
          [0.087, 0.203],
          [0.13, 0.159],
          [0.48, 0.134],
          [0.56, 0.158],
          [0.74, 0.097],
          [0.81, 0.077],
          [height - 0.63, 0.057],
          [height - 0.5, 0.112],
          [height - 0.41, 0.066],
          [height - 0.26, 0.18],
        ],
        10,
      )
    if (height <= 2)
      b.turn(
        'patina',
        metal,
        0,
        0,
        [
          [0, 0.188],
          [0.104, 0.173],
          [0.19, 0.084],
          [height - 0.36, 0.09],
          [height - 0.236, 0.192],
        ],
        8,
      )
    for (const h of height > 2 ? [0.31, 0.59, 0.79, height - 0.51, height - 0.29] : [height - 0.29])
      b.turn(
        'solid',
        brass,
        0,
        0,
        [
          [h, h < 0.7 ? 0.147 : 0.094],
          [h + 0.032, h < 0.7 ? 0.147 : 0.094],
        ],
        10,
        false,
      )
    const sides = 6
    b.turn(
      'solid',
      iron,
      0,
      0,
      [
        [height - 0.295, 0.155],
        [height - 0.23, 0.233],
        [height - 0.19, 0.231],
      ],
      sides,
      true,
      0,
      true,
    )
    b.frame(0, height, 0, 0, () =>
      b.turn(
        'lamp',
        0xffe6ad,
        0,
        0,
        [
          [-0.19, 0.195],
          [0.34, 0.291],
        ],
        sides,
        true,
        0,
        true,
      ),
    )
    for (let i = 0; i < sides; i++) {
      const a = (i * TAU) / sides,
        c = Math.cos(a),
        s = Math.sin(a)
      b.rod(
        'solid',
        iron,
        [s * 0.196, height - 0.22, c * 0.196],
        [s * 0.302, height + 0.357, c * 0.302],
        0.021,
        0.024,
        5,
      )
    }
    b.turn(
      'patina',
      metal,
      0,
      0,
      [
        [height + 0.31, 0.31],
        [height + 0.366, 0.327],
        [height + 0.4, 0.38],
        [height + 0.44, 0.39],
        [height + 0.62, 0.127],
        [height + 0.674, 0.139],
        [height + 0.701, 0.079],
        [height + 0.842, 0.023],
      ],
      sides,
      true,
      0,
      true,
    )
    b.turn(
      'solid',
      brass,
      0,
      0,
      [
        [height + 0.735, 0.043],
        [height + 0.8, 0.065],
        [height + 0.88, 0.022],
      ],
      7,
    )
    for (let i = 0; i < 6; i++) {
      const t = (TAU * (i + 0.5)) / 6
      b.frame(0, height, 0, t, () => {
        for (const s of [-1, 1]) {
          b.rod('patina', metal, [0, 0.104, 0.219], [s * 0.14, 0.296, 0.26], 0.009, 0.009, 5)
          b.rod('patina', metal, [0, -0.093, 0.201], [s * 0.092, -0.182, 0.188], 0.007, 0.007, 4)
        }
      })
    }
    for (const [h, r] of [
      [-0.216, 0.24],
      [0.381, 0.36],
      [0.441, 0.39],
      [0.642, 0.14],
    ]) {
      b.turn(
        'patina',
        0xb39465,
        0,
        0,
        [
          [height + h - 0.013, r],
          [height + h + 0.009, r],
        ],
        6,
        false,
        0,
        true,
      )
    }
    if (height > 2)
      for (const [h, r] of [
        [0.13, 0.185],
        [0.65, 0.149],
        [0.82, 0.094],
        [height - 0.715, 0.093],
        [height - 0.511, 0.12],
      ]) {
        b.turn(
          'patina',
          0xb29560,
          0,
          0,
          [
            [h - 0.032, r * 0.91],
            [h, r],
            [h + 0.032, r * 0.91],
          ],
          10,
          false,
        )
      }
    b.glow(0, height + 0.05, 0, 2.35)
    b.contact(0, 0, 0, 1.05, 1.05)
    b.block(0, 0, 0.24, 0.24, height + 0.69)
  })
}

function bollards(world) {
  for (let offset = -85; offset < 135; offset += 35.4) {
    const b = new Builder(world, '石墩與鎖鏈', 124)
    for (let i = 0; i < 12; i++) {
      const z = offset + i * 2.95
      if (z > 64.5 && z < 73.54) continue
      const x = edge(z) - 0.23
      b.frame(x, 0.076, z, tangent(z), () => {
        b.box('trim', 0xdeccb8, 0, 0.053, 0, 0.48, 0.125, 0.489)
        b.box('trim', 0xe8d7c3, 0, 0.32, 0, 0.39, 0.5, 0.387)
        b.turn(
          'trim',
          0xe5d4bd,
          0,
          0,
          [
            [0.555, 0.28],
            [0.651, 0.27],
            [0.73, 0.19],
            [0.751, 0.12],
          ],
          4,
          true,
          pi * 0.25,
          true,
        )
        for (let side of [-1, 1]) {
          b.rod('solid', iron, [0, 0.517, 0.181 * side], [0, 0.517, 0.225 * side], 0.074, 0.074, 8, true)
        }
        b.block(0, 0, 0.39, 0.39, 0.81)
        b.contact(0, 0.01, 0, 1.06, 1.1)
      })
      const z2 = z + 2.95,
        x2 = edge(z2) - 0.23
      if (z2 > 64.5 && z2 < 73.54) continue
      const pt = (t) => [mix(x, x2, t), 0.598 - 0.837 * t * (1 - t), mix(z, z2, t)]
      for (let j = 0; j < 20; j++) {
        const a = pt(j / 20),
          q = pt((j + 1) / 20)
        b.rod('solid', 0x353639, a, q, 0.022, 0.022, 5)
        const p = pt((j + 0.5) / 20)
        if (z > -28 && z < 97) {
          const s = 0.032
          b.rod('solid', 0x454440, [p[0] - s, p[1], p[2]], [p[0] + s, p[1], p[2]], 0.036, 0.036, 5, true)
        }
      }
    }
    b.finish()
  }
}

function bench(b, x, z, angle) {
  b.frame(x, 0, z, angle, () => {
    for (const s of [-1, 1]) {
      const u = s * 0.76
      for (const q of [-1, 1]) {
        b.rod('patina', metal, [u, 0.06, q * 0.32], [u, 0.476, q * 0.197], 0.041, 0.053)
        b.box('patina', metal, u, 0.054, q * 0.32, 0.182, 0.088, 0.148)
        b.contact(u, 0, q * 0.32, 0.31, 0.32, 0.94)
      }
      b.rod('patina', metal, [u, 0.41, -0.36], [u, 0.405, 0.326], 0.06)
      b.rod('patina', metal, [u, 0.396, -0.302], [u, 0.992, -0.421], 0.046)
      b.rod('patina', metal, [u, 0.406, 0.189], [u, 0.732, 0.22], 0.032)
      b.rod('patina', metal, [u, 0.732, 0.237], [u, 0.746, -0.38], 0.032)
      b.box('solid', 0x98603f, u, 0.756, -0.056, 0.089, 0.059, 0.641)
    }
    for (let j = 0; j < 5; j++)
      b.box('solid', j % 2 ? 0xa35f37 : 0xb97540, 0, 0.491, -0.212 + j * 0.111, 2.01, 0.066, 0.096)
    for (let j = 0; j < 3; j++) {
      b.box(
        'solid',
        j % 2 ? 0xac6840 : 0xba7748,
        0,
        0.653 + j * 0.142,
        -0.271 - j * 0.035,
        2.01,
        0.127,
        0.072,
      )
      for (const u of [-0.76, 0.76])
        b.rod(
          'solid',
          brass,
          [u, 0.65 + j * 0.142, -0.278 - j * 0.035],
          [u, 0.65 + j * 0.142, -0.231 - j * 0.035],
          0.015,
          0.015,
          5,
          true,
        )
    }
    b.contact(0, 0, 0, 3.54, 1.77, 0.67)
    b.block(0, 0, 2, 0.75, 0.98)
  })
}

function wall(b, x, z, angle, w, height, rail = true) {
  b.frame(x, 0, z, angle, () => {
    b.box('wall', 0xf3ebdf, 0, height * 0.5 - 0.025, 0, w, height + 0.087, 0.43)
    b.box('trim', trim, 0, height + 0.069, 0, w + 0.022, 0.15, 0.55)
    b.box('trim', 0xd3c2a9, 0, 0.077, 0, w, 0.23, 0.49)
    if (rail) {
      for (const h of [0.26, 0.715]) b.box('solid', iron, 0, height + h, 0, w, 0.048, 0.057)
      const n = Math.floor(w / 0.194)
      for (let i = 0; i <= n; i++) {
        const a = (w * i) / n - w / 2
        b.box('solid', iron, a, height + 0.51, 0, 0.032, 0.8, 0.034)
        if (i % 2 === 0)
          b.turn(
            'solid',
            iron,
            a,
            0,
            [
              [height + 0.85, 0.017],
              [height + 0.916, 0.049],
              [height + 1.013, 0],
            ],
            4,
            false,
          )
      }
    }
    b.block(0, 0, w, 0.52, height + (rail ? 0.99 : 0.12))
  })
}
function pier(b, x, z, height, w = 0.69) {
  b.box('wall', 0xffe9d8, x, height * 0.5 - 0.03, z, w, height + 0.07, w)
  b.box('trim', 0xc6b399, x, 0.121, z, w + 0.14, 0.29, w + 0.14)
  b.box('trim', 0xc9b7a5, x, height - 0.094, z, w + 0.074, 0.087, w + 0.074)
  b.box('trim', trim, x, height + 0.044, z, w + 0.16, 0.167, w + 0.16)
  b.box('trim', trim, x, height + 0.15, z, w + 0.066, 0.088, w + 0.066)
  b.block(x, z, w, w, height + 0.22)
  b.contact(x, 0, z, w * 2.43, w * 2.43)
}
function roadSign(b, x, z, angle, id) {
  b.frame(x, 0, z, angle, () => {
    b.turn(
      'solid',
      0x667474,
      0,
      0,
      [
        [0, 0.106],
        [0.18, 0.106],
        [0.23, 0.06],
        [2.14, 0.06],
        [2.21, 0.12],
        [2.38, 0.13],
      ],
      10,
    )
    b.box('solid', 0xc6c7be, 0, 2.73, 0, 1.828, 0.894, 0.133)
    for (const s of [-1, 1])
      b.card('sign', 0xffffff, [0, 2.73, 0.071 * s], [s * 0.942, 0, 0], [0, 0.467, 0], [0, 0, s], signUV(id))
    b.block(0, 0, 0.16, 0.17, 2.41)
  })
}

function gardenGate(b) {
  b.frame(-99.33, 0, 44, Math.PI / 2, () => {
    for (const s of [-1, 1]) {
      pier(b, 3.37 * s, 0, 2.24, 0.91)
      lamp(b, 3.37 * s, 2.31, 0, 0.71)
      wall(b, 10.48 * s, 0, 0, 13.4, 1.24, true)
      for (let j = 0; j < 4; j++) pier(b, s * (7 + j * 3.4), 0, 1.94, 0.69)
      b.box('patina', iron, 1.48 * s, 0.16, 0, 2.93, 0.132, 0.093)
      b.box('patina', iron, 1.48 * s, 0.75, 0, 2.93, 0.095, 0.073)
      b.box('patina', iron, 1.48 * s, 1.49, 0, 2.93, 0.077, 0.092)
      for (let i = 0; i < 19; i++) {
        const x = i * 0.154 + 0.078,
          h = 2.38 - 0.63 * (x / 3) ** 1.39
        b.box('patina', iron, x * s, h / 2, 0, i === 0 ? 0.084 : 0.034, h, 0.062)
        b.turn(
          'patina',
          brass,
          x * s,
          0,
          [
            [h - 0.01, 0.062],
            [h + 0.186, 0.001],
          ],
          4,
        )
        b.rod(
          'patina',
          iron,
          [(x - 0.078) * s, h - 0.085, 0],
          [(x + 0.078) * s, h - 0.111, 0],
          0.042,
          0.042,
          4,
        )
        if (i % 2)
          b.turn(
            'patina',
            brass,
            x * s,
            0,
            [
              [0.68, 0.083],
              [0.76, 0.11],
              [0.82, 0.076],
            ],
            6,
          )
      }
    }
    b.card('sign', 0xffffff, [3.37, 1.38, 0.47], [0.39, 0, 0], [0, 0.198, 0], [0, 0, 1], signUV(7))
    b.block(0, 0, 6.6, 0.18, 2.45)
  })
}

export function furnishings(world) {
  bollards(world)
  const b = new Builder(world, '山海關沿岸')
  for (const z of [-63, -51, -38, -25, -11, 11.86, 25.13, 36.64, 55, 76, 96, 112, 128]) {
    lamp(b, edge(z) - pathWidth + 1.06, 0, z)
  }
  for (const z of [-27, -15, 14.4, 20.36, 33.32, 54, 77.4, 99.64])
    bench(b, edge(z) - pathWidth + 1.09, z, pi / 2 + tangent(z))
  for (const [a, end, count] of [
    [-53, 1.3, 13],
    [7.5, 38, 7],
    [50, 119, 15],
  ]) {
    const len = (end - a) / count
    for (let i = 0; i < count; i++) {
      const z = a + len * i
      const x = edge(z) - pathWidth - 0.18,
        q = edge(z + len) - pathWidth - 0.18
      wall(
        b,
        (x + q) / 2,
        z + len / 2,
        pi / 2 + Math.atan((q - x) / len),
        Math.hypot(len, q - x),
        0.79,
        z < 39,
      )
      if (i > 0) pier(b, x, z, 1.65, 0.56)
    }
    pier(b, edge(a) - pathWidth - 0.18, a, 1.96, 0.89)
    pier(b, edge(end) - pathWidth - 0.18, end, 1.96, 0.89)
  }
  // Gateposts and the enamel plaque at the garden entrance.
  for (const z of [1.32, 7.53]) {
    const x = edge(z) - pathWidth - 0.18
    lamp(b, x, 2.08, z, 0.71)
    b.frame(x + 0.47, 1.24, z, pi / 2 + 0.18, () => {
      b.card('sign', 0xffffff, [0, 0, 0.025], [0.421, 0, 0], [0, 0.219, 0], [0, 0, 1], signUV(0))
    })
  }
  roadSign(b, -6.7, 39, 0.33, 3)
  roadSign(b, -7.42, 49.57, 1.1, 1)
  roadSign(b, -24.83, 39.58, 1.28, 1)
  roadSign(b, -42.2, 48.42, 2.39, 3)
  roadSign(b, edge(66) - 1.5, 64, 0.28, 4)
  b.finish()
  const streets = new Builder(world, '銀杏道')
  for (const [x, w, s] of [
    [-20.2, 23, 1],
    [-20.2, 23, -1],
    [-47.84, 9.26, -1],
    [-77.6, 34, -1],
    [-70.34, 53.35, 1],
  ]) {
    const z = 44 + s * 5.61
    wall(streets, x, z, 0, w, 0.78, true)
    for (let i = 0; i < Math.ceil(w / 4.15) + 1; i++) {
      const u = x - w / 2 + (w * i) / Math.ceil(w / 4.15)
      pier(streets, u, z, 1.72, 0.572)
    }
  }
  for (const x of [-52.96, -60.16]) {
    pier(streets, x, 38.39, 2.01, 1.02)
    lamp(streets, x, 2.19, 38.39, 0.76)
    streets.card('sign', 0xffffff, [x, 1.2, 38.935], [0.481, 0, 0], [0, 0.241, 0], [0, 0, 1], signUV(2))
  }
  for (const x of [-15, -31.2, -46, -65, -79.2, -93.3]) {
    lamp(streets, x, 0.095, 47.87)
  }
  for (const x of [-48.6, -62.6, -76.57, -95.84]) bench(streets, x, 48.08, pi)
  for (const z of [-45, -27, -10, 5, 21, 34, 55, 69, 91, 105]) lamp(streets, -41.8, 0.08, z)
  gardenGate(streets)
  streets.finish()
}
