import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { district } from '../src/landscape.js'
import { places, edge, locationAt, princess, tideLine, villa, viewpoint, onPier, pier } from '../src/plan.js'
import { constrain, walkHeight, clearance } from '../src/walk.js'
import { routeMap } from '../src/map.js'
import { presets } from '../src/light.js'

// Build the same architecture, planting and street furniture as in the browser.
// The tests exercise their real transforms and obstacles without a WebGL context.
const material = new THREE.MeshBasicMaterial()
const world = {
  static: new THREE.Group(),
  materials: new Proxy({}, { get: () => material }),
  lights: [],
  obstacles: [],
}
district(world)
const { obstacles } = world
const eye = 1.69
const close = (v, target, tolerance = 0.001) =>
  assert.ok(Math.abs(v - target) <= tolerance, `expected ${v} to be within ${tolerance} of ${target}`)
const point = (x, z) => ({ x, z, y: walkHeight(x, z) + eye })
function local(origin, x, z) {
  const c = Math.cos(origin.a),
    s = Math.sin(origin.a)
  return [origin.x + x * c + z * s, origin.z - x * s + z * c]
}

function walk(p, x, z) {
  const n = Math.max(1, Math.ceil(Math.hypot(x - p.x, z - p.z) / 0.103))
  const dx = (x - p.x) / n,
    dz = (z - p.z) / n
  for (let i = 0; i < n; i++) {
    constrain(p, obstacles, dx, dz)
    const { floor, ceiling } = clearance(p, obstacles)
    assert.ok(ceiling > floor + eye)
    assert.ok(Math.abs(p.y - (floor + eye)) < 0.32, `unexpected step at ${p.x}, ${p.z}`)
    p.y = floor + eye
  }
  close(p.x, x, 0.056)
  close(p.z, z, 0.056)
}

test('every desktop and portrait viewpoint is clear at all times of day', () => {
  for (const [index] of places.entries())
    for (const aspect of [0.44, 1.6])
      for (const [period] of presets.entries()) {
        const v = viewpoint(index, aspect, period)
        assert.equal(locationAt(v.x, v.z), index)
        const p = { ...v, y: walkHeight(v.x, v.z) + v.height }
        constrain(p, obstacles, 0, 0)
        close(p.x, v.x)
        close(p.z, v.z)
        const { floor, ceiling } = clearance(p, obstacles)
        assert.ok(p.y >= floor + eye && p.y < ceiling)
      }
})

test('there is a continuous walk from the waterfront to the avenue, garden and beach, and back', () => {
  const p = point(places[0].x, places[0].z)
  for (const [x, z] of [
    [-1.1, 44],
    [-56.2, 44],
    [-56.2, 36],
    [-56.2, 44],
    [-4, 44],
    [-3.7, 69],
    [5, 69],
    [5, 86],
    [6, 92],
    [5, 69],
    [-3.7, 69],
    [-4, 44],
    [-1.1, 44],
    [0.82, 29.62],
  ])
    walk(p, x, z)
})

test('visitors can walk to the jetty tip from the steps and return to the beach', () => {
  const p = point(5, 69)
  walk(p, ...onPier(3.5, 4))
  walk(p, ...onPier(3.5, 0))
  walk(p, ...onPier(pier.length - 0.25, 0))
  constrain(p, obstacles, 3, 3)
  assert.ok(p.x <= onPier(pier.length, 0)[0] + 0.18)
  walk(p, ...onPier(3.5, 0))
  walk(p, ...onPier(3.5, 4))
  walk(p, 5, 69)
})

test('villa entrances have walkable steps, shelter and solid front doors', () => {
  for (const [building, x, last] of [
    [villa, 0, 5.78],
    [princess, -2.58, 4.87],
  ]) {
    const p = point(...local(building, x, 12.25))
    walk(p, ...local(building, x, last))
    const { floor, ceiling } = clearance(p, obstacles)
    assert.ok(floor > 1.3 && floor < 1.7)
    assert.ok(ceiling > p.y && ceiling < 5.1)
    const [centerX, centerZ] = local(building, x, 0)
    constrain(p, obstacles, centerX - p.x, centerZ - p.z)
    assert.ok(Math.hypot(p.x - centerX, p.z - centerZ) > 4)
  }
})

test('the seawall stops foot traffic without locking a raised or offshore camera', () => {
  const z = 24
  const p = point(edge(z) - 2, z)
  constrain(p, obstacles, 5, 0)
  assert.ok(p.x <= edge(z) - 0.47)
  p.y = eye + 4
  constrain(p, obstacles, 10, 0)
  assert.ok(p.x > edge(z) + 8)
  const before = p.x
  p.y = eye + walkHeight(p.x, z)
  constrain(p, obstacles, 0.45, 0)
  close(p.x, before + 0.45)
  const q = point(9, 88)
  constrain(q, obstacles, 20, 0)
  close(q.x, tideLine(88) - 0.39)
})

test('a fast diagonal move slides along a rotated wall without tunneling', () => {
  const s = Math.SQRT1_2
  const p = point(-25, 13)
  const wall = { x: -25, z: 8, w: 9, d: 0.2, top: 2, c: s, s, under: -Infinity }
  constrain(p, [wall], 1, -8)
  close((p.x + 25) * s + (p.z - 8) * s, 0.44)
  close((p.x + 25) * s - (p.z - 8) * s, 4 * s)
})

test('map markers stay in bounds while flying to the edges of the district', () => {
  for (const x of [-98, 0, 76])
    for (const z of [-47.5, 105]) {
      const map = routeMap({ x, z, yaw: 1.9 }, 0)
      const positions = [...map.matchAll(/left:([.\d-]+)%;top:([.\d-]+)%/g)]
      assert.equal(positions.length, places.length + 1)
      for (const [, u, v] of positions) assert.ok(+u > 0 && +u < 100 && +v > 0 && +v < 100)
    }
})

test('all generated buildings and trees have finite vertices and valid indexed triangles', () => {
  assert.ok(world.static.children.length > 0)
  for (const { geometry: g, name } of world.static.children) {
    const n = g.attributes.position.count
    for (const attribute of Object.values(g.attributes)) {
      assert.equal(attribute.count, n, name)
      assert.ok(attribute.array.every(Number.isFinite), name)
    }
    assert.equal(g.index.count % 3, 0, name)
    assert.ok(
      g.index.array.every((i) => i < n),
      name,
    )
  }
})
