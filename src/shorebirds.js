import * as THREE from 'three'
import { Builder, TAU, randomSeed, clamp, smooth, norm, mix } from './geometry.js'
import { terrainY, tideLine } from './plan.js'

const white = 0xfafaf5,
  red = 0xc64223,
  black = 0x202534,
  grey = 0x9caab3

function oval(b, color, cx, cy, cz, w, h, d) {
  function surface(a, t) {
    const x = Math.sin(a) * Math.cos(t),
      y = Math.sin(t),
      z = Math.cos(a) * Math.cos(t)
    return [[cx + x * w, cy + y * h, cz + z * d], norm([x / w, y / h, z / d])]
  }
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 6; j++) {
      const a = (TAU * i) / 10,
        da = TAU / 10,
        t = ((j - 3) * TAU) / 12,
        dt = TAU / 12
      const points = [surface(a, t), surface(a + da, t), surface(a + da, t + dt), surface(a, t + dt)]
      b.face(
        'solid',
        color,
        points.map((p) => p[0]),
        undefined,
        points.map((p) => p[1]),
      )
    }
}

function model(world) {
  function part(build) {
    const group = new THREE.Group()
    const b = new Builder({ static: group, materials: world.materials }, '沙灘上的海鷗')
    build(b)
    b.finish()
    return group
  }
  const body = part((b) => {
    oval(b, white, 0, 0.172, 0.013, 0.087, 0.085, 0.185)
    oval(b, white, 0, 0.224, -0.096, 0.061, 0.084, 0.071)
    oval(b, grey, 0, 0.209, 0.044, 0.088, 0.058, 0.176)
    oval(b, white, 0, 0.204, 0.188, 0.066, 0.015, 0.083)
    for (const s of [-1, 1]) {
      oval(b, black, 0.029 * s, 0.223, 0.201, 0.026, 0.014, 0.078)
      const x = s * 0.03
      b.rod('solid', red, [x, 0.14, -0.014], [x, 0.076, 0.008], 0.008, 0.007, 5)
      b.rod('solid', red, [x, 0.076, 0.008], [x, 0.014, -0.009], 0.006, 0.005, 5)
      oval(b, red, x, 0.011, -0.023, 0.018, 0.006, 0.034)
    }
  })
  const head = part((b) => {
    oval(b, white, 0, 0, 0, 0.059, 0.058, 0.065)
    b.rod('solid', red, [0, -0.013, -0.052], [0, -0.015, -0.112], 0.014, 0.007, 7)
    b.rod('solid', black, [0, -0.015, -0.112], [0, -0.018, -0.119], 0.007, 0.002, 6)
    for (const s of [-1, 1]) {
      oval(b, 0x596878, s * 0.053, 0.009, 0.021, 0.005, 0.015, 0.012)
      oval(b, black, s * 0.048, 0.006, -0.031, 0.006, 0.007, 0.007)
    }
  })
  const wings = [-1, 1].map((side) =>
    part((b) => {
      const ribs = [
        [0, -0.06, 0.105, 0],
        [0.17, -0.135, 0.059, 0.035],
        [0.33, -0.148, 0.021, 0.035],
        [0.43, -0.082, 0.041, 0.018],
        [0.56, 0.024, 0.081, -0.01],
        [0.62, 0.097, 0.098, -0.042],
      ]
      const strip = ([x, z, d, h]) => [
        [side * x, h, z],
        [side * x, h - 0.011, d],
      ]
      for (let i = 1; i < ribs.length; i++) {
        const [a, c] = strip(ribs[i - 1]),
          [p, q] = strip(ribs[i])
        const face = side > 0 ? [a, c, q, p] : [p, q, c, a]
        b.face('solid', i >= 5 ? black : i === 4 ? 0x586776 : grey, face)
        b.face('solid', i >= 5 ? black : white, face.reverse())
      }
    }),
  )
  const shadow = part((b) => b.contact(0, 0, 0, 0.47, 0.77, 0.45))
  return { body, head, wings, shadow }
}

// A small flock feeds along the last high-water mark. Each gull has its own
// take-off distance, short flight over the swash, and a new landing position.
export function shorebirds(world) {
  const rand = randomSeed(1275)
  const base = model(world)
  const flock = new THREE.Group()
  flock.name = '沙灘海鷗'
  const birds = [
    [77.4, 1.63],
    [79.6, 2.68],
    [81.27, 1.72],
    [83.35, 2.77],
    [85.16, 1.46],
    [86.6, 2.2],
    [97.43, 1.45],
    [99.73, 3.8],
  ].map(([z, margin]) => {
    const body = base.body.clone(),
      head = base.head.clone(),
      shadow = base.shadow.clone()
    const wings = base.wings.map((wing) => wing.clone())
    head.position.set(0, 0.278, -0.134)
    body.add(head, ...wings)
    body.scale.setScalar(rand(0.92, 1.26))
    body.rotation.y = rand(-Math.PI, 0.28)
    flock.add(body, shadow)
    return {
      x: tideLine(z) - margin,
      z,
      body,
      head,
      shadow,
      wings,
      phase: rand(0, TAU),
      trigger: rand(2.6, 3.63),
      margin,
    }
  })
  world.dynamic.add(flock)
  let previous = 0
  return (time, viewer) => {
    flock.visible = world.period !== 3 && (!viewer || Math.hypot(viewer.x - 14, viewer.z - 88) < 62)
    const dt = clamp(time - previous, 0, 0.125)
    previous = time
    if (!flock.visible) return
    for (const b of birds) {
      const { x, z, body, head, wings, shadow, phase } = b
      if (
        !b.flight &&
        viewer &&
        Math.hypot(x - viewer.x, z - viewer.z, terrainY(x, z) + 1.4 - viewer.y) < b.trigger
      ) {
        const direction = z < 79 ? 1 : z > 90 ? -1 : Math.sign(z - viewer.z) || 1
        const destination = z + direction * rand(10.3, 17.4)
        b.flight = {
          x: tideLine(destination) - b.margin,
          z: destination,
          start: time,
          duration: rand(3.2, 4.4),
          height: rand(1.58, 2.77),
        }
      }
      let px = x,
        pz = z,
        arc = 0,
        altitude = 0
      if (b.flight) {
        const f = b.flight,
          t = clamp((time - f.start) / f.duration)
        const s = 0.5 - 0.5 * Math.cos(Math.PI * t)
        px = mix(x, f.x, s) + 2.22 * Math.sin(Math.PI * s)
        pz = mix(z, f.z, s)
        arc = Math.sin(t * Math.PI)
        altitude = arc * f.height
        const yaw = Math.atan2(x - f.x - 6.97 * Math.cos(Math.PI * s), z - f.z) - body.rotation.y
        body.rotation.y += Math.atan2(Math.sin(yaw), Math.cos(yaw)) * (1 - Math.exp(-dt * 8))
        if (t === 1) {
          b.x = f.x
          b.z = f.z
          b.flight = null
        }
      }
      const spread = smooth(0.01, 0.21, arc)
      const peck = Math.pow(Math.max(0, Math.sin(time * 1.73 + phase)), 11) * (1 - spread)
      const y = terrainY(px, pz)
      body.position.set(px, y + 0.01 + altitude, pz)
      body.rotation.x = 0.066 * spread - 0.085 * peck
      head.rotation.y =
        (0.46 * Math.sin(time * 2.15 + phase) + 0.43 * Math.sin(time * 0.49 - phase)) * (1 - spread)
      head.rotation.x = -0.68 * peck
      head.position.y = 0.278 - 0.03 * peck
      const flap = Math.sin(time * 20.8 + phase) * 0.93 + 0.18
      wings.forEach((wing, i) => {
        const side = i * 2 - 1
        wing.position.set(side * 0.053, 0.221, -0.008)
        wing.scale.set(0.39 + 0.61 * spread, 0.45 + 0.55 * spread, 0.44 + 0.56 * spread)
        wing.rotation.set(0, -side * 1.47 * (1 - spread), side * (flap * spread - 0.17 * (1 - spread)), 'ZYX')
      })
      shadow.position.set(px, y + 0.021, pz)
      shadow.visible = altitude < 0.42
    }
  }
}
