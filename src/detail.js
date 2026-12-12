import * as THREE from 'three'

// Keep the vertex attributes shared. The cheaper index buffer skips subpixel
// trim and some overlapping sprays of leaves during motion and at long range.
function reducedIndex(geometry, area, skip) {
  const pos = geometry.attributes.position.array
  const indices = geometry.index.array,
    small = []
  const limit = 4 * area * area
  for (let i = 0; i < indices.length; i += 3) {
    if (skip && Math.floor(i / 6) % skip) continue
    if (area) {
      const a = indices[i] * 3,
        b = indices[i + 1] * 3,
        c = indices[i + 2] * 3
      const x = pos[b] - pos[a],
        y = pos[b + 1] - pos[a + 1],
        z = pos[b + 2] - pos[a + 2]
      const u = pos[c] - pos[a],
        v = pos[c + 1] - pos[a + 1],
        w = pos[c + 2] - pos[a + 2]
      if ((y * w - v * z) ** 2 + (z * u - x * w) ** 2 + (x * v - u * y) ** 2 < limit) continue
    }
    small.push(indices[i], indices[i + 1], indices[i + 2])
  }
  if (!small.length || small.length > 0.88 * indices.length) return null
  const simple = new THREE.BufferGeometry()
  for (const [key, value] of Object.entries(geometry.attributes)) simple.setAttribute(key, value)
  simple.setIndex(small)
  simple.boundingSphere = geometry.boundingSphere
  return simple
}

export function detailLevels(world) {
  const options = {
    bark: [0.057, 0],
    solid: [0.007, 0],
    trim: [0.018, 0],
    patina: [0.004, 0],
    far: [1.18, 0],
    leaf: [0, 2],
    ginkgo: [0, 2],
    needles: [0, 2],
    flower: [0, 2],
    tuft: [0, 3],
    litter: [0, 3],
  }
  const elements = world.static.children.map((mesh) => {
    const { surface, range } = mesh.userData
    const base = mesh.geometry
    const opt = options[surface]
    const simple = mesh.userData.simple || (opt && base.index.count > 156 ? reducedIndex(base, ...opt) : null)
    if (simple && ['bark', 'solid', 'trim', 'patina'].includes(surface)) mesh.userData.shadow = simple
    if (mesh.material.defines?.FOLIAGE) mesh.userData.shadow = base
    const rock = surface === 'reef' || surface === 'ledge'
    const plants = ['leaf', 'ginkgo', 'needles', 'tuft', 'bark'].includes(surface)
    const cutAt = rock ? 32 : plants ? 66 : surface === 'far' ? -Infinity : Infinity
    const fastAt = rock ? 10 : plants ? 7 : surface === 'solid' ? 4 : -Infinity
    return { mesh, base, simple, range, cutAt, fastAt }
  })
  return (full, position) => {
    for (const { mesh, base, simple, range, cutAt, fastAt } of elements) {
      const sphere = base.boundingSphere
      const d = sphere.center.distanceTo(position) - sphere.radius
      mesh.visible = d < range
      mesh.geometry = simple && (d > cutAt || (!full && d >= fastAt)) ? simple : base
    }
  }
}
