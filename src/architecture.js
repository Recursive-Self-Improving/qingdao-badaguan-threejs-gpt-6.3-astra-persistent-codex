import { Builder, TAU, randomSeed, shade, add } from './geometry.js'
import { villa, princess } from './plan.js'
import { signUV } from './textures.js'

const ivory = 0xfff9df,
  cream = 0xefe1c3,
  dress = 0xd7bda0,
  stone = 0xffebe6,
  iron = 0x3c4740
const paneColors = [0x486074, 0x645c4b, 0x274551, 0x405c6a, 0x425969, 0x685542, 0x203a46]
const pi = Math.PI
const front = [0, 0, 1]

// A recessed window with a fanlight, voussoirs, keystone and a projecting sill.
// The fan tracery is geometry so it remains visible from the side in first person.
function windowAt(b, x, y, z, w, h, opts = {}) {
  const {
    arch = false,
    frame = ivory,
    stonework = false,
    glass,
    door = false,
    dark = false,
    lite = false,
  } = opts
  const hash = Math.abs(Math.sin(x * 63 + y * 49 + z * 13 + b.angle) * 197)
  const pane = glass ?? paneColors[Math.floor(hash) % paneColors.length]
  const r = w / 2,
    cap = arch ? Math.min(r * 0.91, h * 0.36) : 0
  const head = h - cap,
    border = stonework ? Math.min(w * 0.15, 0.22) : 0.08
  const edge = stonework ? 0xe1c7af : cream
  const bar = lite ? 0.044 : Math.max(0.038, w * 0.029)
  const bias = stonework ? 0.055 : 0
  b.frame(x, y, z, 0, () => {
    b.box('solid', 0x373432, 0, head / 2, 0.016, w + 0.11, head + 0.09, 0.045)
    b.face(dark || door ? 'solid' : 'glass', dark ? 0x2a292c : door ? 0x493227 : pane, [
      [-r, 0, 0.041],
      [r, 0, 0.041],
      [r, head, 0.041],
      [-r, head, 0.041],
    ])
    if (!dark) {
      for (const side of [-1, 1]) {
        b.box('solid', frame, side * (r - 0.033), head * 0.5, 0.073, 0.085, head, 0.09)
        b.box('solid', frame, 0, side === 1 ? head : 0.025, 0.08, w, 0.07, 0.092)
        if (door) {
          b.box('solid', 0x2a211d, side * r * 0.48, head * 0.5, 0.055, r * 0.85, head * 0.88, 0.06)
          b.box('solid', 0x62402e, side * r * 0.48, head * 0.5, 0.09, r * 0.72, head * 0.82, 0.038)
          b.box('glass', 0x35312e, side * r * 0.48, head * 0.7, 0.112, r * 0.61, head * 0.39, 0.04)
          b.box('solid', 0xe8c486, side * 0.075, head * 0.43, 0.14, 0.04, 0.32, 0.06)
        }
      }
      if (!door) {
        const cols = w > 1.92 ? 4 : w > 1.4 ? 3 : 2
        for (let i = 1; i < cols; i++)
          b.box('solid', frame, -r + (w / cols) * i, head * 0.5, 0.086, bar, head, 0.067)
        for (const k of lite ? [0.7] : [0.22, 0.72]) b.box('solid', frame, 0, head * k, 0.079, w, bar, 0.064)
        if (!arch && !lite) {
          for (let i = 0; i < cols; i++) {
            const l = -r + (w / cols) * i,
              t = w / cols
            for (const s of [-1, 1])
              b.rod(
                'solid',
                frame,
                [l + t * 0.5, head * 0.98, 0.084],
                [l + t * 0.5 + s * t * 0.42, head * 0.73, 0.084],
                0.022,
                0.022,
                4,
              )
          }
        }
      }
    }
    for (const side of [-1, 1]) {
      b.box(
        stonework ? 'trim' : 'solid',
        edge,
        side * (r + border * 0.5 + 0.016),
        head * 0.5,
        0.06 + bias,
        border,
        head + 0.04,
        0.14 + bias,
      )
      if (stonework && !lite)
        for (let j = 0; j < 4; j++)
          b.box(
            'trim',
            shade(edge, j % 2 ? 0.97 : 1.04),
            side * (r + border * 0.55 + 0.014),
            (head * (j + 0.5)) / 4,
            0.105,
            border * 1.14,
            head / 4 - 0.018,
            0.18,
          )
    }
    b.box(stonework ? 'trim' : 'solid', edge, 0, -0.074, 0.12, w + border * 2.7, 0.135, 0.32 + bias)
    if (!arch) {
      b.box(stonework ? 'trim' : 'solid', edge, 0, h + 0.075, 0.084, w + border * 2.35, 0.14, 0.22 + bias)
      return
    }
    const arc = (t, d, dz) => [(r + d) * Math.cos(t), head + (cap + d) * Math.sin(t), dz]
    const divisions = lite ? 8 : 12
    for (let i = 0; i < divisions; i++) {
      const a = (i * pi) / divisions,
        c = ((i + 1) * pi) / divisions
      const t = arc(a, 0, 0.06),
        u = arc(c, 0, 0.06)
      let color = dark ? 0x262524 : pane
      if (opts.stained) color = [0x2b866e, 0x33829b, 0xaf5849, 0xc3ac4b][i % 4]
      b.face(dark ? 'solid' : 'glass', color, [[0, head - 0.02, 0.06], t, u])
      const f = stonework ? 0.206 : 0.119
      b.face(stonework ? 'trim' : 'solid', shade(edge, 0.94 + 0.06 * (i % 3)), [
        arc(a, -0.008, f),
        arc(a, border + 0.04, f),
        arc(c, border + 0.04, f),
        arc(c, -0.008, f),
      ])
      b.face('solid', shade(edge, 0.8), [
        arc(a, border + 0.04, 0.0),
        arc(c, border + 0.04, 0.0),
        arc(c, border + 0.04, f),
        arc(a, border + 0.04, f),
      ])
      b.face('solid', shade(edge, 0.63), [arc(c, 0, 0.05), arc(a, 0, 0.05), arc(a, 0, f), arc(c, 0, f)])
      if (!dark) {
        b.rod('solid', frame, arc(a, -0.025, 0.105), arc(c, -0.025, 0.105), 0.039, 0.039, 4)
        if (i > 0 && i % (lite ? 4 : 3) === 0)
          b.rod('solid', frame, [0, head, 0.089], arc(a, -0.02, 0.089), 0.027, 0.027, 4)
        if (w > 1.55 && !lite)
          b.rod('solid', frame, arc(a, -r * 0.51, 0.097), arc(c, -r * 0.51, 0.097), 0.023, 0.023, 4)
      }
    }
    if (stonework) b.box('trim', 0xf3d7b6, 0, h + border * 0.42, 0.16, 0.22, border * 1.69, 0.2)
  })
}

function roof(b, x, y, z, w, d, h, alongX = true, color = 0xffe6d9) {
  b.frame(x, y, z, alongX ? 0 : pi / 2, () => {
    const l = (alongX ? w : d) / 2,
      r = (alongX ? d : w) / 2,
      slope = Math.hypot(r, h)
    for (const s of [-1, 1]) {
      const a = [-l * s, 0, r * s],
        q = [l * s, 0, r * s],
        t = [l * s, h, 0],
        v = [-l * s, h, 0]
      b.face(
        'tile',
        color,
        [a, q, t, v],
        [
          [0, 0],
          [l * 2, 0],
          [l * 2, slope],
          [0, slope],
        ],
      )
      b.box('solid', 0x794435, 0, -0.12, r * s, l * 2 + 0.12, 0.19, 0.19)
      b.box('solid', cream, 0, -0.235, r * s, l * 2 + 0.09, 0.09, 0.16)
      for (const end of [-l, l])
        b.rod('solid', ivory, [end, -0.02, s * r], [end, h, 0], 0.118, 0.118, 5, true)
    }
    b.rod('solid', 0xb75435, [-l - 0.13, h, 0], [l + 0.13, h, 0], 0.143, 0.143, 8, true)
    b.box('solid', 0x5d4031, 0, -0.1, 0, l * 2, 0.15, r * 2)
  })
}
function chimney(b, x, y, z) {
  b.box('wall', 0xf8eade, x, y + 1, z, 0.8, 2, 0.75)
  b.box('trim', dress, x, y + 2, z, 0.94, 0.18, 0.91)
  for (const s of [-0.21, 0, 0.21])
    b.turn(
      'solid',
      0x654e47,
      x + s,
      z,
      [
        [y + 2, 0.089],
        [y + 2.6, 0.089],
        [y + 2.63, 0.105],
      ],
      6,
    )
}
function balustrade(b, x, y, z, w, height = 0.83, stoneRail = true) {
  const mat = stoneRail ? 'trim' : 'solid',
    c = stoneRail ? cream : iron
  b.box(mat, c, x, y + height, z, w + 0.055, stoneRail ? 0.115 : 0.068, stoneRail ? 0.17 : 0.082)
  b.box(mat, c, x, y + 0.09, z, w, 0.09, 0.115)
  const steps = Math.ceil(w / (stoneRail ? 0.35 : 0.23))
  for (let i = 0; i <= steps; i++) {
    const u = x - w / 2 + (w * i) / steps
    if (stoneRail)
      b.turn(
        'solid',
        ivory,
        u,
        z,
        [
          [y, 0.108],
          [y + 0.2, 0.096],
          [y + height * 0.68, 0.057],
          [y + height, 0.134],
        ],
        6,
        false,
      )
    else b.box('solid', iron, u, y + height / 2, z, 0.035, height, 0.035)
  }
}
function terrace(b, x, z, w, d, y) {
  b.box('wall', stone, x, y / 2, z, w, y, d)
  b.box('trim', dress, x, y, z, w + 0.28, 0.17, d + 0.23)
  b.box('trim', cream, x, y + 0.092, z, w + 0.22, 0.036, d + 0.16)
}
function urn(b, x, y, z) {
  b.box('trim', dress, x, y + 0.085, z, 0.74, 0.17, 0.74)
  b.turn(
    'trim',
    cream,
    x,
    z,
    [
      [y + 0.13, 0.34],
      [y + 0.23, 0.32],
      [y + 0.31, 0.2],
      [y + 0.53, 0.15],
      [y + 0.64, 0.26],
      [y + 0.78, 0.391],
      [y + 1.23, 0.448],
      [y + 1.31, 0.53],
      [y + 1.37, 0.51],
      [y + 1.37, 0.43],
      [y + 1.12, 0.33],
    ],
    24,
    false,
  )
  for (let j = 0; j < 20; j++) {
    const t = (j * TAU) / 20
    const p = (r, h) => [x + r * Math.cos(t), y + h, z + r * Math.sin(t)]
    b.rod('trim', 0xdeccb2, p(0.261, 0.645), p(0.391, 0.795), 0.015, 0.031, 5)
    b.rod('trim', 0xead8bc, p(0.391, 0.795), p(0.443, 1.205), 0.031, 0.017, 5)
  }
  b.turn(
    'solid',
    0x6a5843,
    x,
    z,
    [
      [y + 1.09, 0.34],
      [y + 1.161, 0.36],
    ],
    16,
  )
}
function column(b, x, y, z, height) {
  b.box('trim', dress, x, y + 0.35, z, 0.63, 0.7, 0.63)
  b.turn(
    'trim',
    cream,
    x,
    z,
    [
      [y + 0.62, 0.33],
      [y + 0.79, 0.355],
      [y + 0.93, 0.24],
      [y + height - 0.43, 0.188],
      [y + height - 0.32, 0.23],
      [y + height - 0.18, 0.33],
      [y + height, 0.33],
    ],
    16,
  )
  for (let j = 0; j < 12; j++) {
    const a = (TAU * j) / 12
    b.rod(
      'solid',
      0xe2ceb6,
      [x + Math.cos(a) * 0.23, y + 0.95, z + Math.sin(a) * 0.23],
      [x + Math.cos(a) * 0.19, y + height - 0.42, z + Math.sin(a) * 0.19],
      0.026,
      0.022,
      4,
    )
  }
  b.box('trim', dress, x, y + height - 0.085, z, 0.73, 0.17, 0.73)
}
function ivy(b, x, y, z, w, h) {
  const r = randomSeed(817 + Math.round(y * 100))
  const colors = [0xb83f20, 0x972719, 0x823523, 0xc44023, 0xcb591b, 0x763a23, 0x565c23]
  for (let j = 0; j < 15 * w; j++) {
    const a = r(-0.5, 0.5),
      l = r(0.18, 1) * (1 - 0.9 * Math.abs(a))
    const color = colors[Math.floor(r(0, colors.length))]
    let p = [x + w * a, y + r(-0.06, 0.22), z]
    for (let i = 0; i <= l * h * 3.4; i++) {
      const next = [p[0] + r(-0.14, 0.14), p[1] - r(0.13, 0.25), z + r(0, 0.1)]
      b.rod('solid', 0x634529, p, next, 0.015, 0.012, 3)
      b.card(
        'leaf',
        shade(color, r(0.77, 1.22)),
        add(p, [0, 0, 0.06]),
        [r(0.18, 0.48), r(-0.14, 0.14), 0.045],
        [r(-0.2, 0.2), r(-0.36, -0.19), 0.044],
        [0, 0.36, 1],
      )
      p = next
    }
  }
}

function roofGrille(b) {
  const z = 5.13
  const rim = (x, h = 0) => [x, 10.43 + 0.64 * Math.cos(x * 1.034) + h, z]
  for (const lower of [0, -0.116]) {
    for (let i = 0; i < 24; i++) {
      const x = -1.98 + 0.165 * i
      b.rod('patina', iron, rim(x, lower), rim(x + 0.165, lower), 0.027, 0.027, 5)
    }
  }
  for (let i = -9; i <= 9; i++) {
    const x = i * 0.199
    b.rod('patina', iron, [x, 9.33, z], rim(x, -0.11), i % 4 ? 0.013 : 0.027, undefined, 5)
  }
  for (const side of [-1, 1]) {
    const scroll = (t) => [
      side * (0.29 + (0.34 - 0.045 * t) * Math.sin(t)),
      10.11 + (0.41 - 0.051 * t) * Math.cos(t),
      z + 0.033,
    ]
    for (let i = 0; i < 18; i++)
      b.rod('patina', iron, scroll(i * 0.414), scroll(i * 0.414 + 0.414), 0.021, 0.021, 4)
  }
}

function turret(b) {
  b.frame(-3.95, 0, 5.08, 0, () => {
    const R = 2.51
    b.turn(
      'wall',
      stone,
      0,
      0,
      [
        [0, 2.7],
        [0.48, 2.7],
        [0.63, R],
        [8.9, R],
      ],
      48,
      true,
    )
    b.turn(
      'mosaic',
      0xfff4e3,
      0,
      0,
      [
        [8.9, R],
        [12.25, R],
      ],
      48,
    )
    b.turn(
      'wall',
      0xfff2e7,
      0,
      0,
      [
        [12.23, R],
        [12.62, 2.61],
        [15.27, 2.61],
      ],
      48,
    )
    for (const [y, rs] of [
      [0.5, 2.67],
      [4.92, 2.57],
      [8.86, 2.58],
      [12.15, 2.72],
      [12.45, 2.8],
      [13.2, 2.66],
      [15.05, 2.73],
    ]) {
      b.turn(
        'trim',
        dress,
        0,
        0,
        [
          [y - 0.21, R - 0.02],
          [y - 0.055, rs],
          [y + 0.06, rs],
          [y + 0.15, R - 0.01],
        ],
        48,
        false,
      )
    }
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10
      const x = Math.sin(a) * 2.59,
        z = Math.cos(a) * 2.59
      b.frame(x, 0, z, a, () => {
        windowAt(b, 0, 13.07, 0.006, 0.914, 1.62, { arch: true, stonework: true, dark: true })
        b.box('trim', 0xd1b293, 0, 15.383, 0, 1.025, 0.35, 0.37)
        b.box('trim', 0xf2d5b9, 0, 15.567, 0, 1.045, 0.09, 0.39)
        b.rod('solid', iron, [0, 15.43, 0], [0, 15.81, 0], 0.028)
      })
    }
    for (let i = 0; i < 32; i++) {
      const t = (i * TAU) / 32,
        a = ((i + 1) * TAU) / 32
      b.rod(
        'solid',
        iron,
        [2.6 * Math.sin(t), 15.81, 2.6 * Math.cos(t)],
        [2.6 * Math.sin(a), 15.81, 2.6 * Math.cos(a)],
        0.034,
      )
    }
    for (let i = -3; i <= 3; i++) {
      b.frame(0, 0, 0, (i * TAU) / 9, () => {
        if (Math.abs(i) < 3) {
          if (i !== -1) windowAt(b, 0, 1.79, R, 1.014, 2.68, { arch: true, stonework: true })
          windowAt(b, 0, 5.51, R, 1.06, 2.7, { stonework: true })
          windowAt(b, 0, 9.34, R, 1.01, 2.37)
          b.box('trim', 0xf3d3b3, 0, 11.88, R + 0.01, 1.46, 0.21, 0.38)
        }
      })
    }
    b.turn(
      'solid',
      0x706150,
      0,
      0,
      [
        [15.2, 0.064],
        [17.71, 0.031],
      ],
      8,
    )
    b.block(0, 0, 5.51, 5.51, 15.9, 0, { round: true })
    b.contact(0, 0, 0, 9, 9)
  })
}

function bayWindow(b) {
  b.frame(3.8, 0, 4.94, 0, () => {
    const R = 2.32,
      ap = R * Math.cos(pi / 8)
    for (const [k, c, y1, y2] of [
      ['wall', stone, 0, 1.7],
      ['mosaic', 0xe8dad0, 1.7, 9.14],
      ['wall', 0xffefe3, 9.14, 11.91],
    ]) {
      b.turn(
        k,
        c,
        0,
        0,
        [
          [y1, R],
          [y2, R],
        ],
        8,
        true,
        pi / 8,
        true,
      )
    }
    for (const y of [0.61, 1.67, 4.88, 5.4, 8.85, 9.18, 11.6, 11.99]) {
      b.turn(
        'trim',
        dress,
        0,
        0,
        [
          [y - 0.13, R],
          [y - 0.056, R + 0.14],
          [y + 0.047, R + 0.14],
          [y + 0.12, R],
        ],
        8,
        false,
        pi / 8,
        true,
      )
    }
    for (let i = -1; i <= 1; i++)
      b.frame(0, 0, 0, (i * pi) / 4, () => {
        windowAt(b, 0, 1.98, ap, 1.37, 2.61, { arch: true, stonework: true })
        windowAt(b, 0, 5.84, ap, 1.48, 2.49, { arch: true, stonework: true, stained: i === 0 })
        windowAt(b, 0, 9.55, ap, 1.13, 1.72, { stonework: true, lite: true })
        ivy(b, 0.11, 5.65, ap + 0.27, 2.19, i === 1 ? 4.65 : 1.61)
        if (i >= 0) {
          ivy(b, 0.05, 5.38, ap + 0.31, 2, 1.94)
          // The stems climb the outside corner, then fan out under the sill.
          for (let j = 0; j < 20; j++) {
            const stalk = (t) => [
              0.85 + 0.058 * Math.sin(t * 0.66),
              0.12 + t * 0.419,
              ap + 0.18 + 0.034 * Math.cos(t * 1.1),
            ]
            b.rod('solid', 0x563b24, stalk(j), stalk(j + 1), 0.027 - j * 0.0008, 0.026 - j * 0.0008, 5)
          }
          ivy(b, 0.82, 8.57, ap + 0.19, 0.4, 4.01)
          ivy(b, 0.85, 6.99, ap + 0.23, 0.49, 2.88)
          ivy(b, 0.64, 8.39, ap + 0.21, 0.76, 0.49)
          ivy(b, 0.78, 3.46, ap + 0.23, 0.67, 2.31)
          ivy(b, 0.79, 1.79, ap + 0.24, 0.42, 1.81)
        }
        b.box('trim', dress, 0, 12.078, ap + 0.023, 1.42, 0.24, 0.31)
        b.box('trim', cream, 0, 12.22, ap + 0.023, 1.46, 0.079, 0.35)
      })
    b.block(0, 0, 4.64, 4.64, 12.2, 0, { round: true })
  })
}

export function huashi(world) {
  const b = new Builder(world, '花石樓')
  b.frame(villa.x, 0, villa.z, villa.a, () => {
    b.block(0, 0, 13.46, 10.59, 9.42)
    b.block(-0.46, -1.89, 11.23, 7.04, 13.23)
    b.block(3.84, -3.2, 0.95, 0.94, 14.55)
    b.block(-3.05, -0.78, 0.95, 0.94, 14.69)
    b.contact(0, 0, 0, 25, 20, 0.95)
    b.box('wall', stone, 0, 2.65, 0, 13.2, 5.3, 10.4)
    b.box('mosaic', 0xf4decc, 0, 7.23, 0, 13.18, 3.98, 10.38)
    b.box('wall', stone, -0.46, 10.46, -1.89, 10.84, 3.1, 6.6)
    for (const y of [0.51, 1.55, 5.15, 8.91, 9.27]) b.box('trim', dress, 0, y, 0, 13.57, 0.196, 10.73)
    for (const y of [11.77, 12.07]) b.box('trim', dress, -0.46, y, -1.89, 11.24, 0.19, 7.07)
    for (let side of [-1, 1]) {
      b.frame(side * 6.61, 0, 0, (pi / 2) * side, () => {
        for (let i = 0; i < 3; i++) {
          const u = -3.27 + i * 3.27
          windowAt(b, u, 0.53, 0.01, 1.55, 0.72, { arch: true, lite: true })
          for (let j = 0; j < 2; j++)
            windowAt(b, u, 1.97 + 3.68 * j, 0.01, 2.16, 2.74, {
              arch: true,
              stonework: true,
              stained: j === 1 && i === 1,
            })
        }
        ivy(b, side * -3.08, 8.91, 0.3, 2.57, 5.19)
        b.turn(
          'solid',
          0x416456,
          4.9,
          0.26,
          [
            [0.13, 0.089],
            [9.33, 0.089],
          ],
          8,
        )
      })
      b.frame(-0.46, 0, side === 1 ? 1.43 : -5.22, side === 1 ? 0 : pi, () => {
        for (let j = 0; j < 4; j++)
          windowAt(b, -3.9 + j * 2.56, 9.6, 0, 1.13, 1.67, { lite: true, stonework: true })
      })
    }
    b.frame(0, 0, -5.22, pi, () => {
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 2; i++)
          windowAt(b, -5.14 + j * 2.57, 1.98 + 3.68 * i, 0, 1.37, 2.55, { arch: true, lite: true })
    })
    // Low tiled roof and chimney pots behind the crenellated parapet.
    roof(b, -0.44, 12.09, -1.88, 10.62, 6.31, 1.01, true, 0xce9580)
    chimney(b, 3.84, 11.89, -3.2)
    chimney(b, -3.05, 12.04, -0.78)
    turret(b)
    bayWindow(b)
    // Entry loggia
    windowAt(b, 0, 1.63, 5.21, 1.98, 3.18, { arch: true, door: true, frame: iron, stonework: true })
    windowAt(b, 0, 5.77, 5.22, 2.26, 2.66, { arch: true, stonework: true, stained: true })
    terrace(b, 0, 6.44, 4.3, 2.59, 1.52)
    b.box('trim', dress, 0, 5.18, 6.38, 4.57, 0.28, 2.67)
    b.box('trim', cream, 0, 5.39, 6.38, 4.77, 0.16, 2.78)
    for (const s of [-1, 1]) {
      column(b, 1.74 * s, 1.62, 7.14, 3.49)
      b.block(1.74 * s, 7.14, 0.59, 0.59, 5.1)
      b.frame(2.19 * s, 5.44, 6.47, pi / 2, () => balustrade(b, 0, 0, 0, 2.31))
    }
    balustrade(b, 0, 5.44, 7.64, 4.48)
    roofGrille(b)
    b.box('trim', dress, 0, 9.38, 5.2, 3.39, 0.18, 0.27)
    for (let i = -3; i <= 3; i++) b.box('trim', cream, i * 0.46, 9.57, 5.197, 0.34, 0.21, 0.24)
    b.turn(
      'patina',
      iron,
      0,
      6.14,
      [
        [4.81, 0.124],
        [4.91, 0.198],
        [5.06, 0.185],
      ],
      10,
    )
    b.frame(0, 4.76, 6.14, 0, () =>
      b.turn(
        'lamp',
        0xffe6ad,
        0,
        0,
        [
          [-0.13, 0.027],
          [-0.09, 0.1],
          [0.08, 0.12],
        ],
        10,
      ),
    )
    for (let j = 0; j <= 8; j++) b.box('trim', dress, j * 0.5 - 2, 4.97, 7.55, 0.097, 0.25, 0.44)
    for (let j = 0; j < 10; j++) {
      const y = 1.6 - 0.158 * j,
        z = 7.8 + 0.34 * j
      b.box('trim', 0xc3ab92, 0, y * 0.5, z, 4.31, y, 0.38)
      b.box('trim', 0xf7dfc2, 0, y, z, 4.4, 0.05, 0.402)
    }
    for (const s of [-1, 1]) {
      b.box('wall', stone, s * 2.26, 0.55, 10.8, 0.88, 1.11, 0.88)
      b.box('trim', cream, s * 2.26, 1.12, 10.8, 1, 0.14, 1)
      urn(b, 2.26 * s, 1.17, 10.8)
      b.block(2.26 * s, 10.8, 0.93, 0.93, 2.51)
      b.block(2.11 * s, 8.96, 0.14, 3.27, 2.53)
      b.rod('solid', iron, [2.11 * s, 1.17, 10.36], [2.11 * s, 2.51, 7.37], 0.057)
      for (let j = 0; j < 8; j++)
        b.rod(
          'solid',
          iron,
          [2.11 * s, 1.39 - 0.16 * j, 7.65 + j * 0.343],
          [2.11 * s, 2.39 - 0.153 * j, 7.65 + j * 0.343],
          0.028,
        )
    }
    b.card('sign', 0xffffff, [1.34, 3.01, 5.36], [0.37, 0, 0], [0, 0.194, 0], front, signUV(0))
    b.glow(0, 4.69, 6.14, 1.2)
    b.block(0, 6.4, 4.4, 2.62, 1.65)
    // Keep the shaded landing walkable under the first floor balcony.
    b.block(0, 6.38, 4.57, 2.67, 6.38, 0, { under: 5.02 })
  })
  b.finish()
}

function gable(b, x, y, z, w, d, h, color) {
  for (const s of [-1, 1]) {
    const f = z + (s * d) / 2
    b.face('solid', color, [
      [x - (w / 2) * s, y - 0.04, f],
      [x + (w / 2) * s, y - 0.04, f],
      [x, y + h, f],
    ])
  }
  for (const s of [-1, 1]) {
    const f = z + (s * (d + 0.82)) / 2
    b.face('solid', color, [
      [x - (w + 0.88) * 0.5 * s, y, f],
      [x + (w + 0.88) * 0.5 * s, y, f],
      [x, y + h + 0.43, f],
    ])
  }
  roof(b, x, y + 0.015, z, w + 0.88, d + 0.82, h + 0.43, false)
}

export function princessVilla(world) {
  const b = new Builder(world, '公主樓')
  const mint = 0x70b5ad,
    green = 0x4c958c
  b.frame(princess.x, 0, princess.z, princess.a, () => {
    b.block(0, 0, 12.95, 8.56, 11.55)
    b.contact(0, 0, 0, 26, 17, 0.95)
    b.box('wall', 0xf3edda, 0, 0.68, 0, 12.91, 1.36, 8.5)
    b.box('plaster', mint, 0, 4.44, 0, 12.69, 6.53, 8.4)
    b.box('solid', ivory, 0, 7.63, 0, 12.99, 0.23, 8.64)
    roof(b, 0, 7.87, 0, 13.43, 9.27, 3.54)
    chimney(b, -4.57, 9.24, -1.47)
    b.box('plaster', mint, 3.51, 5.51, 4.36, 4.27, 8.62, 3.42)
    b.box('wall', cream, 3.51, 0.59, 4.36, 4.52, 1.32, 3.56)
    b.block(3.51, 4.45, 4.53, 3.72, 14.46)
    gable(b, 3.51, 9.81, 4.36, 4.27, 3.42, 4.1, mint)
    b.frame(3.51, 0, 6.08, 0, () => {
      b.box('solid', ivory, 0, 5.45, 0.03, 1.76, 7.21, 0.097)
      b.box('solid', green, 0, 5.45, 0.082, 1.58, 7.11, 0.05)
      for (const y of [1.74, 5.44]) windowAt(b, 0, y, 0.135, 1.48, y === 1.74 ? 2.36 : 3.34, { arch: y > 5 })
      for (const sign of [-1, 1]) {
        windowAt(b, sign * 1.08, 1.74, 0.03, 0.48, 2.36, { lite: true })
        b.box('solid', cream, sign * 0.865, 6.56, 0.117, 0.086, 4.94, 0.092)
        b.box('solid', ivory, sign * 0.865, 6.56, 0.182, 0.042, 4.94, 0.039)
      }
      b.box('solid', ivory, 0, 4.28, 0.124, 3.29, 0.125, 0.095)
      b.box('solid', cream, 0, 4.86, 0.132, 1.46, 0.84, 0.073)
      for (let j = -5; j <= 5; j++) b.box('solid', ivory, j * 0.118, 4.86, 0.19, 0.075, 0.767, 0.073)
      b.box('patina', iron, 0, 5.31, 0.211, 1.87, 0.05, 0.083)
      for (let j = -2; j <= 2; j++) {
        const l = 2.11 - Math.abs(j) * 0.67
        b.box('solid', ivory, j * 0.23, 10.76, 0.45, 0.113, l, 0.075)
        b.box('solid', green, j * 0.23, 10.76, 0.493, 0.061, l - 0.093, 0.04)
      }
    })
    for (const s of [-1, 1])
      b.frame(3.51 + 2.139 * s, 0, 5.17, (s * pi) / 2, () => {
        windowAt(b, 0, 1.71, 0.01, 1.03, 2.77)
        windowAt(b, 0, 6, 0.01, 1.03, 2.78)
      })
    for (let i = 0; i < 3; i++) {
      const x = -5 + i * 2.35
      windowAt(b, x, 1.71, 4.22, 1.42, 2.3, { door: i === 1 })
      windowAt(b, x, 5.06, 4.22, 1.39, 1.98)
    }
    b.box('plaster', mint, -2.61, 4.26, 5.67, 7.8, 0.5, 3.39)
    b.box('solid', ivory, -2.61, 4.54, 5.68, 7.87, 0.11, 3.49)
    balustrade(b, -2.61, 4.6, 7.27, 7.75, 0.76, false)
    for (const x of [-6.25, 0.95]) {
      b.box('plaster', mint, x, 2.63, 7.08, 0.365, 2.94, 0.37)
      b.block(x, 7.08, 0.36, 0.37, 4.08)
    }
    b.block(-2.61, 5.67, 7.8, 3.39, 5.4, 0, { under: 4.01 })
    terrace(b, -2.61, 5.88, 7.93, 3.5, 1.26)
    b.block(-2.61, 5.87, 7.93, 3.5, 1.36)
    for (let j = 0; j < 8; j++) {
      const y = 1.38 - j * 0.169
      b.box('trim', 0xf7ecda, -2.58, y * 0.5, 7.84 + j * 0.34, 4.18, y, 0.38)
    }
    for (const s of [-1, 1])
      b.frame(6.357 * s, 0, 0, (s * pi) / 2, () => {
        for (let i = -1; i <= 1; i++)
          for (const y of [1.78, 5.01]) windowAt(b, i * 2.39, y, 0.02, 1.46, 2.1, { lite: true })
      })
    for (const s of [-1, 1]) {
      const x = s * 6.442
      b.turn(
        'patina',
        green,
        x,
        -3.93,
        [
          [0.41, 0.082],
          [7.54, 0.082],
        ],
        8,
      )
      for (const y of [0.64, 2.23, 4.44, 6.47, 7.46])
        b.turn(
          'patina',
          ivory,
          x,
          -3.93,
          [
            [y, 0.109],
            [y + 0.057, 0.109],
          ],
          8,
        )
    }
    b.frame(0, 0, -4.22, pi, () => {
      for (let i = -2; i <= 2; i++)
        for (const y of [1.78, 5.01]) windowAt(b, i * 2.46, y, 0.01, 1.52, 2.17, { lite: true })
    })
    b.card('sign', 0xffffff, [1.32, 2.63, 4.47], [0.35, 0, 0], [0, 0.185, 0], front, signUV(2))
    b.glow(-2.57, 3.7, 6.54, 1.15)
    ivy(b, -5.7, 4.89, 7.51, 1.7, 2.96)
  })
  b.finish()
}

export function cottage(world, x, z, angle, type) {
  const b = new Builder(world, '花園別墅', 155)
  const r = randomSeed(Math.abs(x * 991 + z * 154))
  const w = r(9.8, 12.7),
    d = r(6.7, 9.41),
    h = r(6.78, 7.73)
  const color = [0xf7d396, 0xf5ebd6, 0xfffaeb, 0xe9a07c, 0xeee9d9][type % 5]
  b.frame(x, 0, z, angle, () => {
    b.block(0, 0, w + 0.18, d + 0.18, h + 4.05)
    b.box('wall', 0xf8f2ed, 0, 0.64, 0, w + 0.18, 1.3, d + 0.17)
    b.box(type % 3 === 2 ? 'brick' : 'solid', color, 0, h / 2 + 0.51, 0, w, h - 1, d)
    b.contact(0, 0, 0, w * 1.65, d * 1.7, 0.76)
    b.box('solid', ivory, 0, 3.76, 0, w + 0.18, 0.148, d + 0.21)
    for (let s of [-1, 1]) {
      b.frame(0, 0, d * 0.5 * s, s < 0 ? pi : 0, () => {
        b.face('solid', color, [
          [-w * 0.5, h, 0],
          [w * 0.5, h, 0],
          [0, h + 3.46, 0],
        ])
        for (let i = -2; i <= 2; i++) {
          const u = (i * w) / 5.33
          windowAt(b, u, 1.5, 0.02, 1.1, 1.94, { lite: true, door: i === 0, arch: type % 3 === 1 })
          windowAt(b, u, 4.33, 0.02, 1.1, 1.91, { lite: true })
          if (type % 3 === 0) {
            for (const sign of [-1, 1])
              b.box('solid', 0x426057, u + sign * 0.787, 5.295, 0.08, 0.33, 1.96, 0.14)
          }
        }
        windowAt(b, 0, h + 0.34, 0.04, 1.1, 1.48, { lite: true, arch: true })
        if (s === 1) {
          terrace(b, 0, 1.16, 4.13, 2.3, 1.34)
          b.box('solid', cream, 0, 3.94, 1.11, 4.52, 0.23, 2.38)
          for (const k of [-1, 1]) b.box('solid', ivory, 1.82 * k, 2.63, 2, 0.246, 2.43, 0.246)
          balustrade(b, 0, 4.02, 2.31, 4.38, 0.83, false)
          b.block(0, 1.16, 4.13, 2.33, 4.89)
          b.block(0, 3.27, 2.8, 2.1, 1.44)
          for (let j = 0; j < 6; j++)
            b.box('trim', dress, 0, (6 - j) * 0.12, 2.39 + j * 0.35, 2.8, (6 - j) * 0.24, 0.37)
        }
      })
      b.frame(s * w * 0.5, 0, 0, (s * pi) / 2, () => {
        for (const y of [1.64, 4.42])
          for (let j = -1; j < 2; j++) windowAt(b, j * d * 0.3, y, 0.02, 1.13, 1.95, { lite: true })
      })
    }
    roof(b, 0, h, 0, w + 1.04, d + 1.29, 3.92, false)
    chimney(b, 2, h + 2.04, -1.96)
    if (type % 2 === 1) {
      b.frame(-w * 0.45, 0, d * 0.51, 0, () => {
        b.turn(
          'solid',
          color,
          0,
          0,
          [
            [0, 1.81],
            [h + 0.51, 1.81],
          ],
          8,
          true,
          pi / 8,
          true,
        )
        b.turn(
          'tile',
          0xffece0,
          0,
          0,
          [
            [h + 0.51, 2.21],
            [h + 4.32, 0.08],
          ],
          8,
          true,
          pi / 8,
          true,
        )
        b.turn(
          'trim',
          cream,
          0,
          0,
          [
            [h + 0.32, 1.94],
            [h + 0.54, 1.98],
          ],
          8,
          true,
          pi / 8,
          true,
        )
        b.block(0, 0, 3.72, 3.72, h + 4.39, 0, { round: true })
        for (let i = -2; i <= 1; i++)
          b.frame(0, 0, 0, (i * pi) / 4, () => {
            for (const y of [1.63, 4.41]) windowAt(b, 0, y, 1.69, 0.85, 1.88, { lite: true })
          })
      })
    }
  })
  b.finish()
}
