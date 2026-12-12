import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { reflectionCamera } from '../src/reflection.js'
import { shorebirds } from '../src/shorebirds.js'
import { bankPoint, headland } from '../src/headland.js'
import { Builder } from '../src/geometry.js'
import { terrainY, seaLevel, tideLine } from '../src/plan.js'

test('the reflection stays registered with the shoreline under arbitrary yaw and pitch', () => {
  const camera = new THREE.PerspectiveCamera(54, 1.6, 0.083, 1400)
  const mirror = new THREE.PerspectiveCamera(),
    vp = new THREE.Matrix4()
  for (const [yaw, pitch] of [
    [-0.121, 0.104],
    [2.65, -0.22],
    [0.17, -0.41],
  ]) {
    camera.position.set(6, 1.7, 70)
    camera.rotation.set(pitch, -yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    reflectionCamera(camera, mirror, vp)
    assert.equal(mirror.position.y, 2 * seaLevel - camera.position.y)
    const p = new THREE.Vector3(
      camera.position.x + 20 * Math.sin(yaw),
      seaLevel,
      camera.position.z - 20 * Math.cos(yaw),
    )
    const a = p.clone().project(camera),
      b = p.clone().applyMatrix4(vp)
    assert.ok(Math.abs(a.x - b.x) < 1e-6)
    assert.ok(Math.abs(a.y + b.y) < 1e-6)
    assert.ok(Math.abs(b.z + 1) < 1e-6)
    const below = p.clone()
    below.y -= 1
    assert.ok(below.applyMatrix4(vp).z < -1)
    assert.ok(vp.elements.every(Number.isFinite))
  }
})

test('shorebirds respond to an approaching walker, land on the sand and leave at night', () => {
  const world = {
    dynamic: new THREE.Group(),
    period: 1,
    materials: { solid: new THREE.MeshBasicMaterial(), contact: new THREE.MeshBasicMaterial() },
  }
  const update = shorebirds(world)
  const group = world.dynamic.children[0]
  const bird = group.children[0]
  const far = new THREE.Vector3(2, 1.8, 60)
  update(0, far)
  const ground = bird.position.clone()
  update(1, ground.clone().add(new THREE.Vector3(0, 1.6, 0)))
  update(2.6, far)
  assert.ok(bird.position.y > ground.y + 1)
  update(7, far)
  assert.ok(Math.abs(ground.z - bird.position.z) > 9)
  const { x, y, z } = bird.position
  assert.ok(x < tideLine(z))
  assert.ok(Math.abs(y - terrainY(x, z)) < 0.03)
  world.period = 3
  update(8, far)
  assert.equal(group.visible, false)
})

test('tree placement follows both triangles of a skewed slope, including its crest and edges', () => {
  const rows = [
    [
      [-2, 4, 1],
      [-2, 1, 8],
    ],
    [
      [2, 3, 3],
      [2, -4, 10],
    ],
  ]
  // A non-planar face would give different heights with bilinear interpolation.
  assert.deepEqual(bankPoint(rows, -1, 3.25), [-1, 3, 3.25])
  assert.deepEqual(bankPoint(rows, 1, 7.75), [1, -1, 7.75])
  assert.deepEqual(bankPoint(rows, 0, 5.5), [0, 2, 5.5])
  assert.deepEqual(bankPoint(rows, 0, -12), [0, 3.5, 2])
  assert.deepEqual(bankPoint(rows, 4, 23), [2, -4, 10])
})

test('the tree trunks of a generated cape intersect its hillside', () => {
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
  const world = {
    static: new THREE.Group(),
    materials: new Proxy({}, { get: () => material }),
  }
  const b = new Builder(world, 'cape')
  headland(b, 87, true, 87 * 245 - 135)
  b.finish()
  const trees = world.static.children.find((mesh) => mesh.userData.surface === 'grove')
  const terrain = world.static.children.filter((mesh) => ['brush', 'cliff'].includes(mesh.userData.surface))
  assert.ok(trees.geometry.index.count > 1800)
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 100)
  const p = trees.geometry.attributes.position
  for (let i = 0; i < p.count; i += 4) {
    const x = (p.getX(i) + p.getX(i + 1)) * 0.5
    const z = (p.getZ(i) + p.getZ(i + 1)) * 0.5
    ray.ray.origin.set(x, 40, z)
    const hits = ray.intersectObjects(terrain, false)
    // The ridge can start precisely at a trunk. The shared coordinate is
    // stored in float32 on the GPU, so allow a millimetre towards the sea.
    if (!hits.length) {
      ray.ray.origin.z += 0.001
      ray.intersectObjects(terrain, false, hits)
    }
    assert.ok(hits.length > 0, 'No hillside at ' + [x, z])
    assert.ok(p.getY(i) <= hits[0].point.y + 0.002, 'Floating tree at ' + [x, z])
  }
})
