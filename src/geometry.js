import * as THREE from 'three'

export const TAU = Math.PI * 2
export const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export function randomSeed(seed) {
  return (a = 0, b = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return a + ((b - a) * seed) / 4294967296
  }
}
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const length = (a) => Math.hypot(...a)
export const norm = (a) => {
  const d = length(a) || 1
  return [a[0] / d, a[1] / d, a[2] / d]
}
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const rgb = (color) =>
  Array.isArray(color) ? color : [(color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255]
export const shade = (color, k) => rgb(color).map((x) => x * k)
export const tint = (a, b, t) => {
  const q = rgb(b)
  return rgb(a).map((x, i) => mix(x, q[i], t))
}
export const up = [0, 1, 0]
export const radial = (a, r = 1, y = 0) => [Math.sin(a) * r, y, Math.cos(a) * r]

/** Indexed buffers are shared by all details using a given surface in a neighbourhood. */
class Batch {
  pos = []
  nor = []
  col = []
  uv = []
  index = []
  face(p, n, c, uv) {
    const start = this.pos.length / 3
    for (let i = 0; i < p.length; i++) {
      this.pos.push(...p[i])
      this.nor.push(...(Array.isArray(n[0]) ? n[i] : n))
      this.col.push(...(Array.isArray(c[0]) ? c[i] : c))
      this.uv.push(...uv[i])
      if (i >= 2) this.index.push(start, start + i - 1, start + i)
    }
  }
  finish() {
    const geom = new THREE.BufferGeometry()
    for (const [name, data, size] of [
      ['position', this.pos, 3],
      ['normal', this.nor, 3],
      ['color', this.col, 3],
      ['uv', this.uv, 2],
    ])
      geom.setAttribute(name, new THREE.Float32BufferAttribute(data, size))
    geom.setIndex(this.index)
    geom.computeBoundingSphere()
    return geom
  }
}

const rotate = (p, s, c) => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]
const uvs = (w, h) => [
  [0, 0],
  [w, 0],
  [w, h],
  [0, h],
]
const corners = uvs(1, 1)

/**
 * The frame stack lets details such as mullions, vines and front steps be laid out
 * in facade coordinates. Transforms are baked once so there is no per-frame traversal.
 */
export class Builder {
  origin = [0, 0, 0]
  angle = 0
  sin = 0
  cos = 1
  batches = new Map()
  constructor(world, name, range = Infinity) {
    this.world = world
    this.name = name
    this.range = range
  }
  frame(x, y, z, angle, draw) {
    const origin = this.origin,
      old = this.angle
    this.origin = this.point([x, y, z])
    this.angle = old + angle
    this.cos = Math.cos(this.angle)
    this.sin = Math.sin(this.angle)
    draw()
    this.origin = origin
    this.angle = old
    this.cos = Math.cos(old)
    this.sin = Math.sin(old)
  }
  point(p) {
    return add(this.origin, rotate(p, this.sin, this.cos))
  }
  vector(v) {
    return rotate(v, this.sin, this.cos)
  }
  batch(kind) {
    let batch = this.batches.get(kind)
    if (!batch) {
      batch = new Batch()
      this.batches.set(kind, batch)
    }
    return batch
  }
  face(kind, color, points, uv = corners, normal = null) {
    if (!normal) normal = norm(cross(sub(points[1], points[0]), sub(points[2], points[0])))
    const n = Array.isArray(normal[0]) ? normal.map((q) => this.vector(q)) : this.vector(normal)
    this.batch(kind).face(
      points.map((q) => this.point(q)),
      n,
      rgb(color),
      uv,
    )
  }
  box(kind, color, x, y, z, w, h, d, angle = 0) {
    const s = Math.sin(this.angle + angle),
      c = Math.cos(this.angle + angle)
    const center = this.point([x, y, z])
    const pts = []
    for (const j of [-h / 2, h / 2])
      for (const k of [-d / 2, d / 2])
        for (const i of [-w / 2, w / 2])
          pts.push([center[0] + i * c + k * s, center[1] + j, center[2] - i * s + k * c])
    const b = this.batch(kind),
      col = rgb(color)
    const rect = (a, r, t, l, n, u, v) => b.face([pts[a], pts[r], pts[t], pts[l]], n, col, uvs(u, v))
    rect(2, 3, 7, 6, [s, 0, c], w, h)
    rect(1, 0, 4, 5, [-s, 0, -c], w, h)
    rect(3, 1, 5, 7, [c, 0, -s], d, h)
    rect(0, 2, 6, 4, [-c, 0, s], d, h)
    rect(6, 7, 5, 4, up, w, d)
    rect(0, 1, 3, 2, [0, -1, 0], w, d)
  }
  plane(kind, color, x, y, z, w, d, angle = 0) {
    const s = Math.sin(angle),
      c = Math.cos(angle)
    this.face(
      kind,
      color,
      [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ].map(([u, v]) => [x + u * w * 0.5 * c + v * d * 0.5 * s, y, z - u * w * 0.5 * s + v * d * 0.5 * c]),
      uvs(w, d),
      up,
    )
  }
  // Revolve a bottom-to-top list of (height, radius) pairs.
  turn(kind, color, x, z, profile, steps = 12, cap = true, offset = 0, flat = false) {
    const batch = this.batch(kind),
      col = rgb(color),
      center = this.point([x, 0, z])
    const width = TAU * Math.max(...profile.map((p) => p[1]))
    const dirs = Array.from({ length: steps + 1 }, (_, i) => radial(this.angle + offset + (TAU * i) / steps))
    for (let k = 1; k < profile.length; k++) {
      const [y0, r0] = profile[k - 1],
        [y1, r1] = profile[k]
      const dy = y1 - y0,
        dr = r0 - r1
      const normals = dirs.map((t) => norm([t[0] * dy, dr, t[2] * dy]))
      for (let i = 0; i < steps; i++) {
        const a = dirs[i],
          b = dirs[i + 1],
          u0 = (width * i) / steps,
          u1 = (width * (i + 1)) / steps
        const point = (v, r, y) => [center[0] + r * v[0], center[1] + y, center[2] + r * v[2]]
        const n0 = normals[i],
          n1 = normals[i + 1]
        batch.face(
          [point(a, r0, y0), point(b, r0, y0), point(b, r1, y1), point(a, r1, y1)],
          flat ? norm(add(n0, n1)) : [n0, n1, n1, n0],
          col,
          [
            [u0, y0],
            [u1, y0],
            [u1, y1],
            [u0, y1],
          ],
        )
      }
    }
    if (cap) {
      for (const top of [true, false]) {
        const [y, r] = top ? profile.at(-1) : profile[0]
        if (r === 0) continue
        const p = dirs.slice(0, -1).map((v) => [center[0] + v[0] * r, center[1] + y, center[2] + v[2] * r])
        if (!top) p.reverse()
        batch.face(
          p,
          top ? up : [0, -1, 0],
          col,
          p.map((q) => [q[0], q[2]]),
        )
      }
    }
  }
  rod(kind, color, from, to, r0, r1 = r0, steps = 6, cap = false) {
    const a = this.point(from),
      b = this.point(to),
      axis = sub(b, a)
    const u = norm(cross(axis, Math.abs(axis[1]) > 0.9 * length(axis) ? [0, 0, 1] : up))
    const v = norm(cross(axis, u)),
      d = length(axis)
    const batch = this.batch(kind),
      col = rgb(color)
    const width = TAU * (r0 + r1) * 0.5
    let n0 = u,
      p = add(a, u, r0),
      q = add(b, u, r1)
    const top = [],
      bottom = []
    for (let i = 1; i <= steps; i++) {
      const t = (TAU * i) / steps
      const n1 = add(add([0, 0, 0], u, Math.cos(t)), v, Math.sin(t))
      const p1 = add(a, n1, r0),
        q1 = add(b, n1, r1)
      const l = ((i - 1) / steps) * width,
        r = (i / steps) * width
      batch.face([p, p1, q1, q], [n0, n1, n1, n0], col, [
        [l, 0],
        [r, 0],
        [r, d],
        [l, d],
      ])
      if (cap) {
        top.push(q)
        bottom.push(p)
      }
      n0 = n1
      p = p1
      q = q1
    }
    if (cap) {
      const uv = top.map((t) => [t[0], t[2]])
      batch.face(top, norm(axis), col, uv)
      batch.face(bottom.reverse(), norm(sub(a, b)), col, uv)
    }
  }
  card(kind, color, center, right, top, normal, uv = corners) {
    const a = add(center, right, -1),
      b = add(center, right)
    this.face(kind, color, [add(a, top, -1), add(b, top, -1), add(b, top), add(a, top)], uv, normal)
  }
  block(x, z, w, d, height, angle = 0, options = {}) {
    const p = this.point([x, 0, z])
    this.world.obstacles.push({
      x: p[0],
      z: p[2],
      w: w / 2,
      d: d / 2,
      top: p[1] + height,
      c: Math.cos(this.angle + angle),
      s: Math.sin(this.angle + angle),
      under: -Infinity,
      ...options,
    })
  }
  contact(x, y, z, w, d, strength = 0.65, angle = 0) {
    const s = Math.sin(angle),
      c = Math.cos(angle)
    this.card(
      'contact',
      [strength, 0, 0],
      [x, y + 0.012, z],
      [(w * c) / 2, 0, (-w * s) / 2],
      [(-d * s) / 2, 0, (-d * c) / 2],
      up,
    )
  }
  glow(x, y, z, r) {
    this.world.lights.push({ p: this.point([x, y, z]), r })
  }
  finish() {
    for (const [kind, batch] of this.batches) {
      const mesh = new THREE.Mesh(batch.finish(), this.world.materials[kind])
      if (!mesh.material) throw new Error('Missing material ' + kind)
      mesh.name = this.name + ' · ' + kind
      mesh.matrixAutoUpdate = false
      mesh.userData.range = this.range
      mesh.userData.surface = kind
      this.world.static.add(mesh)
    }
    this.batches.clear()
  }
}
