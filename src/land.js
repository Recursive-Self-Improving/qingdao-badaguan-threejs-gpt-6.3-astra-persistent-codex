import * as THREE from 'three'
import { Builder, TAU, randomSeed, clamp, rgb, shade, mix, up } from './geometry.js'
import { beachDetails } from './beach.js'
import { headland } from './headland.js'
import { edge, tangent, seaLevel, pathWidth, beach, tideLine, reefArea } from './plan.js'

function terrain(world) {
  const b = new Builder(world, '濱海步道')
  const paving = 0xfff0dc
  for (let z = -120; z < 187; z += 1) {
    const n = z + 1,
      x = edge(z),
      nx = edge(n)
    function top(a, bx, d, h, c, mat) {
      const w = bx - a
      b.face(
        mat,
        c,
        [
          [nx + a, h, n],
          [nx + bx, h, n],
          [x + bx, h, z],
          [x + a, h, z],
        ],
        [
          [0, -n],
          [w, -n],
          [w, -z],
          [0, -z],
        ],
        up,
      )
      if (d > 0) {
        b.face(
          'trim',
          c,
          [
            [nx + bx, h - d, n],
            [x + bx, h - d, z],
            [x + bx, h, z],
            [nx + bx, h, n],
          ],
          [
            [0, 0],
            [1, 0],
            [1, d],
            [0, d],
          ],
        )
        b.face(
          'trim',
          c,
          [
            [x + a, h - d, z],
            [nx + a, h - d, n],
            [nx + a, h, n],
            [x + a, h, z],
          ],
          [
            [0, 0],
            [1, 0],
            [1, d],
            [0, d],
          ],
        )
      }
    }
    top(-pathWidth, 0, 0, 0, paving, 'path')
    top(-pathWidth, -pathWidth + 0.21, 0.06, 0.037, 0xdfd2ba, 'trim')
    top(-0.44, 0, 0.13, 0.084, 0xe5d9c9, 'trim')
    top(-0.78, -0.63, 0, 0.009, 0xc0ad98, 'trim')
    b.face(
      'wall',
      0xf3eddd,
      [
        [nx, -4, n],
        [x, -4, z],
        [x, 0, z],
        [nx, 0, n],
      ],
      [
        [n, 0],
        [z, 0],
        [z, 4],
        [n, 4],
      ],
    )
    b.face(
      'grass',
      0xfffaeb,
      [
        [-210, -0.037, n],
        [nx - pathWidth + 0.1, -0.037, n],
        [x - pathWidth + 0.1, -0.037, z],
        [-210, -0.037, z],
      ],
      [
        [-210, -n],
        [nx - pathWidth, -n],
        [x - pathWidth, -z],
        [-210, -z],
      ],
      up,
    )
    const sand = (t, k) => {
      const e = edge(t)
      return [e + (tideLine(t) - e + 1) * k, mix(mix(-2.44, -1.12, beach(t)), seaLevel - 0.12, k), t]
    }
    const p = [sand(n, 0), sand(n, 1), sand(z, 1), sand(z, 0)]
    b.face(
      'sand',
      0xfff5e3,
      p,
      p.map((v) => [v[0], v[2]]),
    )
  }
  // Descending steps at the quieter end of the beach.
  for (let j = 0; j < 10; j++) {
    const x = edge(69) + j * 0.56,
      z = 69,
      y = -0.16 * j
    b.box('trim', 0xf5ebd7, x, y - 0.88, z, 0.6, 1.76, 8.2)
    b.box('trim', 0xc2b7a4, x + 0.275, y - 0.08, z, 0.06, 0.127, 8.21)
  }
  b.finish()
}

function roads(world) {
  const b = new Builder(world, '居庸關路與庭院')
  for (const [x, z, len, angle] of [
    [-60.7, 44, 114, 0],
    [-38, 26, 190, Math.PI / 2],
  ]) {
    b.frame(x, 0, z, angle, () => {
      b.plane('trim', 0x757675, 0, angle ? 0.016 : 0.012, 0, len, 6.1)
      for (const s of [-1, 1]) {
        for (let i = 0; i < len; i += 2) {
          const u = -len / 2 + i + 1
          if ((!angle && Math.abs(u - 22.7) < 5.4) || (angle && Math.abs(u + 18) < 5.4)) continue
          b.box('trim', 0xd3cfc3, u, 0.05, 3.17 * s, 1.99, 0.14, 0.29)
          b.box('path', 0xf2eee6, u, 0.037, 4.23 * s, 2, 0.14, 1.89)
        }
      }
    })
  }
  // Garden paths
  b.plane('path', 0xfcede0, -5.95, 0.016, 3.65, 7, 10.8, 0.89)
  b.plane('path', 0xffebce, -58.3, 0.023, 30.19, 3.82, 20.2, 0.209)
  b.plane('path', 0xf1dfc2, -52.78, 0.008, 31.11, 18, 3, 0.016)
  b.plane('path', 0xfff4ea, -48.9, 0.027, 30.6, 15, 2.1, 0)
  b.plane('path', 0xe8e4d9, -20.71, 0.012, -17.85, 34, 2.7, 0.1)
  b.plane('path', 0xefe9e1, -29.68, 0.016, 5.01, 2.81, 43, 0.03)
  b.finish()
}

// Simplified scans are set into the shoreline at different tide heights. Project
// exposed vertices into a small mask so the water shader can break around each rock.
function shoreRocks(world) {
  const rand = randomSeed(93728)
  const canvas = document.createElement('canvas')
  const { left, near, width, depth } = reefArea
  const pixels = 4
  canvas.width = width * pixels
  canvas.height = depth * pixels
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = 'rgba(255,255,255,.32)'
  function addRocks(kind, x, z, y, w, h, d, angle) {
    const tone = rand(0.95, 1.26)
    function place(source, project) {
      const geom = source.clone()
      const p = geom.getAttribute('position'),
        color = []
      if (kind === 'reef') {
        // Keep the perimeter of each scan just below the waterline.
        for (let i = 0; i < p.count; i++) {
          const r = Math.hypot((p.getX(i) - 0.6) / 10.5, (p.getZ(i) + 0.9) / 14.15)
          const drop = clamp((r - 0.61) * 3.1)
          p.setY(i, p.getY(i) - drop * drop * 1.27)
        }
      }
      geom.scale(w, h, d)
      geom.rotateY(angle)
      geom.translate(x, seaLevel + y, z)
      for (let i = 0; i < p.count; i++) {
        const v = p.getY(i) - seaLevel
        const light = tone * clamp(0.81 + v * 0.32, 0.66, 1.12)
        color.push(light, light, light)
        if (!project || v < -0.18 || i % 4) continue
        const a = p.getX(i),
          b = p.getZ(i)
        ctx.beginPath()
        ctx.arc((a - left) * pixels, (b - near) * pixels, rand(1, 5.6), 0, TAU)
        ctx.fill()
      }
      geom.setAttribute('color', new THREE.Float32BufferAttribute(color, 3))
      geom.computeBoundingSphere()
      return geom
    }
    const mesh = new THREE.Mesh(place(world.textures[kind + 'Mesh'], true), world.materials[kind])
    mesh.userData.simple = place(world.textures[kind + 'SmallMesh'], false)
    mesh.userData.shadow = mesh.userData.simple
    mesh.name = '潮間帶'
    mesh.userData.range = 139
    mesh.userData.surface = kind
    world.static.add(mesh)
  }
  for (let z = -87; z < 137; z += 8.7) {
    if (beach(z) > 0.41) continue
    addRocks(
      'ledge',
      edge(z) + 2.16,
      z,
      -0.254,
      rand(0.84, 1.34),
      rand(1.09, 1.59),
      rand(1.12, 1.52),
      tangent(z) + rand(-0.4, 0.4) + (rand() > 0.5 ? 0 : Math.PI),
    )
  }
  // Stagger the reefs, leaving open stretches of water between them.
  for (const [x, z, y, w, h, d, a] of [
    [11.33, 26.42, -0.565, 0.39, 0.86, 0.54, -0.74],
    [13.2, 15, -0.31, 0.45, 0.97, 0.45, -1.62],
    [23, 5.4, -0.46, 0.51, 0.73, 0.63, 0.27],
    [15, -21, -0.37, 0.78, 1.11, 1.03, -0.43],
    [16, -49, -0.48, 0.93, 1.42, 0.84, 0.83],
    [64, -54, -0.54, 0.59, 0.65, 0.82, 0.02],
    [19, 49, -0.41, 0.63, 1.04, 0.63, 2.1],
    [33, 105, -0.18, 0.87, 1.07, 0.75, 2.25],
    [29, 116, -0.4, 0.65, 1.36, 1.34, 0.55],
    [58, 79, -0.56, 0.52, 0.76, 0.44, 0.74],
    [22, 136, -0.6, 0.81, 1.35, 1.05, 1.53],
    [29, 139, -0.62, 0.65, 1.1, 0.68, -0.71],
    [59, -115, -0.69, 0.75, 0.73, 0.86, 0.72],
    [28, -80, -0.31, 0.94, 1.2, 1.42, 1.36],
  ])
    addRocks('reef', x, z, y, w, h, d, a)
  beachDetails(world, (x, z, size) => {
    ctx.beginPath()
    ctx.arc((x - left) * pixels, (z - near) * pixels, size * pixels, 0, TAU)
    ctx.fill()
  })
  world.reefMask = new THREE.CanvasTexture(canvas)
}

function mountains(world) {
  const r = randomSeed(43145)
  const b = new Builder(world, '海岬與遠山')
  // Successive ridges, interrupted by open water to the south.
  for (let layer = 0; layer < 3; layer++) {
    const radius = 540 - 128 * layer
    let prev = null
    for (let i = 0; i <= 428; i++) {
      const a = TAU * (i / 428 - 0.39)
      const hill =
        Math.sin(a * 7 + layer * 0.51) * 0.028 +
        Math.sin(a * 15 + layer) * 0.009 +
        Math.sin(a * 31) * 0.004 +
        Math.sin(a * 121) * 0.002
      const top = (Math.cos(a + 0.33) + 0.88) * 0.044 + Math.max(0, -Math.sin(a)) * 0.104 + hill + 0.024
      const gap = 1.34 + 0.29 * Math.sin(a * 5 + layer) + layer * 0.1
      const h =
        top -
        0.035 * layer -
        0.19 * Math.max(0, Math.sin(a) * 1.8 - gap) -
        0.12 * Math.max(0, 1.25 - Math.abs(a - 1.42))
      const q = [Math.sin(a) * radius, radius * h, -Math.cos(a) * radius]
      if (prev) {
        const c = rgb([0x687d96, 0x54758b, 0x3a6466][layer])
        const p = [q, [q[0], -18, q[2]], [prev[0], -18, prev[2]], prev]
        b.face('far', c, p, undefined, [0.08, 0.72, 0.24])
      }
      prev = q
      if (i % 86 === 85) b.finish()
    }
    b.finish()
  }
  // Modern towers peek out of the wooded hills, with the old villa quarter below.
  for (const [x0, z0, width, hi] of [
    [37, -346, 122, 56],
    [-226, 72, 177, 62],
    [44, 364, 130, 48],
  ]) {
    for (let i = 0; i < 57; i++) {
      const x = x0 + r(-1, 1) * width * 0.5,
        z = z0 + r(-28, 28)
      const h = r(0.17, 1) * hi * (1 - (0.64 * Math.abs(x0 - x)) / width)
      const w = r(3.21, 11.39)
      const c = shade(0x89a0ae, r(0.66, 1.24))
      b.box('skyline', c, x, h * 0.5 - 5, z, w, h + 4, w * 0.85)
      if (i % 3 === 0) b.box('far', c, x, h - 1, z, w * 0.51, 4, w * 0.57)
      if (i % 5 === 0) b.box('far', c, x, h + 1, z, 0.23, 7, 0.25)
      for (let j = 0; j < 4; j++)
        b.box('far', shade(c, 0.84), x - w * 0.36 + w * 0.24 * j, h * 0.5 - 4, z, 0.21, h - 1, w * 0.86)
    }
    b.finish()
  }
  for (const [x, z, radius, angle] of [
    [-34, -178, 161, 0],
    [-46, 223, 191, Math.PI],
    [-201, 54, 211, Math.PI / 2],
    [-174, 13, 157, Math.PI / 2],
    [-72, -135, 87, -0.15],
    [-63, 192, 87, 3.25],
  ]) {
    b.frame(x, 0, z, angle, () => headland(b, radius, x > -100, radius * 245 + z))
    b.finish()
  }
  // An evergreen belt closes the ends of the inland lanes.
  for (let side = 0; side < 3; side++) {
    for (let i = 0; i < 252; i++) {
      const x = side === 0 ? r(-153, -123) : r(-128, 8)
      const z = side === 0 ? r(-87, 162) : side === 1 ? r(124, 166) : r(-105, -68)
      // The first rows by the promenade use full trees and shrubs.
      const verge = side && (side === 1 ? z < 153 : z > -91)
      if (x > edge(z) - (verge ? 26 : 9)) continue
      const k = r(2.71, 5.75),
        t = r(-0.83, 0.83) + (side === 0 ? 1.57 : 0)
      const c = shade(i % 6 ? 0x507943 : 0xe6972f, r(0.76, 1.46))
      b.card(
        'grove',
        [shade(c, 0.56), shade(c, 0.67), shade(c, 1.24), c],
        [x, k - 0.08, z],
        [Math.cos(t) * k * 0.99, 0, Math.sin(t) * k * 0.99],
        [0, k, 0],
        [0.18, 0.79, 0.41],
      )
    }
    b.finish()
  }
  b.finish()
}

export function land(world) {
  terrain(world)
  roads(world)
  shoreRocks(world)
  mountains(world)
}
