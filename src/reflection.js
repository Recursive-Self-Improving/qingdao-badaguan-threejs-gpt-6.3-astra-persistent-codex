import * as THREE from 'three'
import { seaLevel, edge } from './plan.js'

// Reflect the camera about the mean waterline. Clipping against that same
// plane keeps submerged rock skirts and the underside of the beach out of view.
export function reflectionCamera(view, mirror, matrix) {
  mirror.copy(view, false)
  mirror.position.y = 2 * seaLevel - view.position.y
  mirror.rotation.x = -view.rotation.x
  mirror.updateMatrixWorld()
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -seaLevel).applyMatrix4(mirror.matrixWorldInverse)
  // Oblique near-plane clipping. The far corner opposite the plane stays fixed.
  const clip = new THREE.Vector4(...plane.normal.toArray(), plane.constant)
  const p = mirror.projectionMatrix.elements
  const corner = new THREE.Vector4(
    (Math.sign(clip.x) + p[8]) / p[0],
    (Math.sign(clip.y) + p[9]) / p[5],
    -1,
    (1 + p[10]) / p[14],
  )
  clip.multiplyScalar(2 / clip.dot(corner))
  p[2] = clip.x
  p[6] = clip.y
  p[10] = clip.z + 1
  p[14] = clip.w
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
  matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
}

export function reflections(renderer, camera, world) {
  const view = new THREE.PerspectiveCamera()
  const { uReflection, uVessels, uMirrorVP, uReflect, uTime } = world.water.uniforms
  const target = new THREE.WebGLRenderTarget(1, 1)
  const vessels = new THREE.WebGLRenderTarget(1, 1)
  uReflection.value = target.texture
  uVessels.value = vessels.texture
  let last = -Infinity
  function reflect(scene, texture) {
    const alpha = renderer.getClearAlpha()
    renderer.setClearAlpha(0)
    renderer.setRenderTarget(texture)
    const pass = world.light.values.uMirrorPass
    pass.value = 1
    try {
      renderer.render(scene, view)
    } finally {
      pass.value = 0
      renderer.setRenderTarget(null)
      renderer.setClearAlpha(alpha)
    }
  }
  const skip = new Set(['contact', 'litter', 'grass', 'flower', 'tuft', 'sign', 'track'])
  function paint(moving) {
    uReflect.value = 0
    const { x, y, z } = camera.position
    if (
      moving ||
      (x < edge(z) - 14 && y < 5) ||
      camera.rotation.x > THREE.MathUtils.degToRad(camera.fov * 0.5)
    )
      return
    const height = Math.round(Math.min(494, Math.sqrt(219000 / camera.aspect)))
    target.setSize(Math.round(height * camera.aspect), height)
    reflectionCamera(camera, view, uMirrorVP.value)
    world.detail(false, view.position)
    for (const obj of world.static.children) {
      if (skip.has(obj.userData.surface)) obj.visible = false
    }
    reflect(world.static, target)
    vessels.setSize(target.width, target.height)
    uReflect.value = 1
    last = -Infinity
  }
  // Mooring drift is much slower than the ripples that distort the reflection.
  function boats() {
    if (!uReflect.value || (uTime.value >= last && uTime.value - last < 0.33)) return
    reflect(world.boats, vessels)
    last = uTime.value
  }
  return { paint, boats }
}
