import * as THREE from 'three'
import { detailLevels } from './detail.js'
import { loadTextures } from './textures.js'
import { atmosphere, bakeShadows, createMaterials } from './light.js'
import { addSkyAndSea } from './sky.js'
import { huashi, princessVilla, cottage } from './architecture.js'
import { land } from './land.js'
import { furnishings } from './furniture.js'
import { coastline, lanterns } from './coast.js'
import { trees } from './trees.js'

export function district(world) {
  huashi(world)
  princessVilla(world)
  for (const [x, z, a, type] of [
    [-18.3, 27, 1.31, 0],
    [-14, -29, 1.27, 1],
    [-19.5, 65, 1.58, 2],
    [-24, 86, 1.66, 3],
    [-58, 65, 3.01, 1],
    [-86, 66, 3.22, 0],
    [-83, 21, 0.11, 2],
    [-54, -17, 1.45, 3],
    [-116, 44, 1.63, 3],
    [-108, -19, 0.3, 1],
    [-74, 113, 3, 2],
    [-60, -58, 0.07, 0],
  ])
    cottage(world, x, z, a, type)
  furnishings(world)
  trees(world)
}

export async function landscape(renderer) {
  const light = atmosphere()
  const textures = await loadTextures()
  const world = {
    scene: new THREE.Scene(),
    dynamic: new THREE.Scene(),
    revision: 0,
    period: 1,
    static: new THREE.Group(),
    light,
    textures,
    obstacles: [],
    lights: [],
    materials: createMaterials(light, textures),
  }
  world.scene.add(world.static)
  land(world)
  addSkyAndSea(world)
  district(world)
  lanterns(world)
  const animate = coastline(world)
  world.detail = detailLevels(world)
  const shadows = bakeShadows(renderer, world.static, light)
  world.setTime = (i) => {
    light.apply(i)
    world.period = i
    world.revision++
    shadows()
  }
  shadows()
  world.update = (t, viewer) => {
    light.values.uTime.value = t
    animate(t, viewer)
  }
  return world
}
