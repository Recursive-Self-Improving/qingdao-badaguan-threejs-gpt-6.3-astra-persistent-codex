import * as THREE from 'three'
import { clamp, mix, smooth } from './geometry.js'
import {
  edge,
  beach,
  terrainY,
  tideLine,
  villa,
  princess,
  places,
  viewpoint,
  pier,
  alongPier,
  onPier,
  pierHeight,
} from './plan.js'

const radius = 0.24,
  eye = 1.69
const keys = [
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'KeyE',
  'KeyQ',
  'ShiftLeft',
  'ShiftRight',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
]

function stair(point, x, z, offset, width, top, last, depth) {
  const c = Math.cos(point.a),
    s = Math.sin(point.a)
  const u = c * (x - point.x) - s * (z - point.z) - offset
  const v = s * (x - point.x) + c * (z - point.z)
  if (Math.abs(u) > width / 2 || v < (point === villa ? 5.16 : 4.08) || v > last + 0.08) return 0
  return top * clamp((last + 0.08 - v) / depth)
}

export function walkHeight(x, z) {
  if (x >= edge(z)) {
    // Leave clearance over the rock shelf if the visitor descends offshore.
    const reef = (1 - smooth(5, 15, x - edge(z))) * (1 - smooth(0.12, 0.43, beach(z)))
    return Math.max(terrainY(x, z), pierHeight(x, z), -2.63 + 2.55 * reef)
  }
  return (
    stair(villa, x, z, 0, 4.27, 1.63, 11.06, 3.3) || stair(princess, x, z, -2.58, 4.21, 1.36, 10.48, 2.77)
  )
}

function offshore(x, z) {
  return z >= 54 && z <= 104 ? x > tideLine(z) - 0.38 : x > edge(z) - 0.44
}

// Resolve the shortest penetration against trunks, towers and rotated boxes
// so movement can slide along the face of a garden wall.
export function constrain(state, colliders, dx, dz) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.16))
  const feet = state.y - eye
  for (let i = 0; i < steps; i++) {
    let x = state.x + dx / steps,
      z = clamp(state.z + dz / steps, -47.5, 105)
    x = clamp(x, -98, 76)
    const coast = edge(z)
    if (feet < 1.17) {
      const onSteps = z > 65.4 && z < 72.6
      const onSand = state.x > edge(state.z) - 0.04 && state.z >= 54 && state.z <= 104
      const [u, v] = alongPier(state.x, state.z)
      const onDeck = u >= 0 && u <= pier.length && Math.abs(v) <= pier.half + 0.01
      if (onDeck && feet < -0.32 && x > tideLine(z) - 0.39) {
        const [along, across] = alongPier(x, z)
        const span = pier.half - 0.14
        ;[x, z] = onPier(clamp(along, 0, pier.length - 0.14), clamp(across, -span, span))
      } else if (offshore(state.x, state.z)) {
        // Take-off from land requires clearing the chain. After descending over
        // water, keep the current position and allow a return via the beach.
        if (feet < -0.31 && !onSteps) x = Math.max(x, coast + 0.39)
      } else if (onSteps || onSand) {
        z = clamp(z, 54, 104)
        x = clamp(x, onSteps ? -98 : edge(z) + 0.68, tideLine(z) - 0.39)
      } else {
        x = Math.min(x, coast - 0.48)
      }
    }
    const floor = walkHeight(x, z)
    for (const o of colliders) {
      if (o.top < Math.max(feet, floor) + 0.15 || state.y <= o.under - 0.1) continue
      const a = x - o.x,
        b = z - o.z
      if (Math.abs(a) > o.w + o.d + radius || Math.abs(b) > o.w + o.d + radius) continue
      if (o.round) {
        const d = Math.hypot(a, b)
        if (d < o.w + radius) {
          x = o.x + (d ? a / d : 1) * (o.w + radius)
          z = o.z + (d ? b / d : 0) * (o.w + radius)
        }
        continue
      }
      const u = a * o.c - b * o.s,
        v = b * o.c + a * o.s
      const px = o.w + radius - Math.abs(u),
        pz = o.d + radius - Math.abs(v)
      if (px <= 0 || pz <= 0) continue
      if (px < pz) {
        const d = (u < 0 ? -1 : 1) * px
        x += o.c * d
        z -= o.s * d
      } else {
        const d = (v < 0 ? -1 : 1) * pz
        x += o.s * d
        z += o.c * d
      }
    }
    state.x = x
    state.z = z
  }
}

// A portico can be both a ceiling above the entry and a terrace under a
// raised viewpoint. Choose from the current side before applying vertical input.
export function clearance({ x, y, z }, colliders) {
  let floor = walkHeight(x, z),
    ceiling = Infinity
  const gap = radius - 0.015
  for (const o of colliders) {
    if (o.top <= floor + 0.15) continue
    const a = x - o.x,
      b = z - o.z
    if (
      o.round
        ? a * a + b * b >= (o.w + gap) ** 2
        : Math.abs(a * o.c - b * o.s) >= o.w + gap || Math.abs(b * o.c + a * o.s) >= o.d + gap
    )
      continue
    if (y <= o.under - 0.1) ceiling = Math.min(ceiling, o.under - 0.15)
    else floor = o.top
  }
  return { floor, ceiling }
}

export function walker(canvas, camera, world, onMove) {
  const pressed = new Map()
  const p = { x: 0, z: 0, y: 0, yaw: 0, pitch: 0 }
  const touchPad = document.getElementById('joystick')
  const fingers = new Map()
  const raycaster = new THREE.Raycaster()
  let velocityX = 0,
    velocityZ = 0,
    lift = 0,
    scroll = 0
  let goal = null,
    pad = null,
    panX = 0,
    panY = 0
  let yaw = 0,
    pitch = 0,
    blocked = false,
    changed = true,
    lastInput = performance.now()
  let stepX = 0,
    stepZ = 0
  const down = (code) => Number(pressed.has(code))

  function sync() {
    camera.position.set(p.x, p.y, p.z)
    camera.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
    onMove(p)
  }
  function stop() {
    lastInput = performance.now()
    pressed.clear()
    scroll = velocityX = velocityZ = stepX = stepZ = panX = panY = 0
    fingers.clear()
    goal = pad = null
    if (touchPad) touchPad.hidden = true
  }
  function go(pose) {
    const index = places.indexOf(pose)
    if (index >= 0) pose = viewpoint(index, camera.aspect, world.period)
    stop()
    lift = Math.max(0, pose.height - eye)
    yaw = pose.yaw
    pitch = pose.pitch
    Object.assign(p, { x: pose.x, z: pose.z, y: walkHeight(pose.x, pose.z) + pose.height, yaw, pitch })
    sync()
    changed = true
  }
  function target(x, y) {
    raycaster.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera)
    const ray = raycaster.ray
    if (ray.direction.y > -0.035) return
    let dest
    for (let i = 0; i < 3; i++) {
      const ground = dest ? walkHeight(dest.x, dest.z) : 0
      const distance = clamp((ground - p.y) / ray.direction.y, 0.1, 39)
      dest = ray.at(distance, new THREE.Vector3())
    }
    goal = dest
    world.mark?.(dest.x, walkHeight(dest.x, dest.z), dest.z)
  }
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener('pointerdown', (e) => {
    if (blocked) return
    e.preventDefault()
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(e.pointerId)
    const finger = {
      x: e.clientX,
      y: e.clientY,
      originX: e.clientX,
      originY: e.clientY,
      button: e.button,
      t: performance.now(),
    }
    fingers.set(e.pointerId, finger)
    if (e.pointerType === 'touch' && !pad && e.clientX < innerWidth * 0.38) {
      pad = finger
      if (touchPad) {
        touchPad.hidden = false
        touchPad.style.left = e.clientX + 'px'
        touchPad.style.top = e.clientY + 'px'
        touchPad.firstElementChild.style.transform = 'none'
      }
    }
    goal = null
  })
  canvas.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId)
    if (!f || blocked) return
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y
    f.x = e.clientX
    f.y = e.clientY
    const dist = Math.hypot(f.x - f.originX, f.y - f.originY)
    if (dist > 5) f.moved = true
    if (f === pad) {
      advance()
      const k = 1 / Math.max(46, dist)
      stepX = (f.x - f.originX) * k
      stepZ = (f.originY - f.y) * k
      if (touchPad)
        touchPad.firstElementChild.style.transform = 'translate(' + stepX * 35 + 'px,' + -stepZ * 35 + 'px)'
    } else if (f.button === 1 || (e.pointerType === 'touch' && !pad && fingers.size === 2)) {
      // A middle-button drag or a two-finger vertical drag adjusts altitude.
      for (const finger of fingers.values()) finger.moved = true
      lift = clamp(lift - dy * (f.button === 1 ? 0.028 : 0.014), 0, 32)
    } else if (f.button === 2) {
      panX += dx * 0.015
      panY -= dy * 0.015
    } else {
      const speed = (e.pointerType === 'touch' ? 2.54 : 2.22) / Math.max(590, innerHeight)
      yaw += dx * speed
      pitch = clamp(pitch - dy * speed, -1.47, 1.47)
    }
  })
  function end(e) {
    const f = fingers.get(e.pointerId)
    if (!f) return
    if (f === pad) {
      advance()
      pad = null
      stepX = stepZ = 0
      if (touchPad) touchPad.hidden = true
    }
    if (
      !f.moved &&
      f.button === 0 &&
      e.type === 'pointerup' &&
      fingers.size === 1 &&
      performance.now() - f.t < 480
    )
      target(f.x, f.y)
    fingers.delete(e.pointerId)
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, end)
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (blocked) return
      e.preventDefault()
      scroll = clamp(scroll - e.deltaY * (e.deltaMode === 0 ? 0.016 : 0.42), -6.2, 6.2)
      goal = null
    },
    { passive: false },
  )
  window.addEventListener('keydown', (e) => {
    if (blocked || e.metaKey || e.ctrlKey || e.altKey || !keys.includes(e.code)) return
    e.preventDefault()
    if (pressed.has(e.code)) return
    advance()
    pressed.set(e.code, performance.now())
    goal = null
  })
  window.addEventListener('keyup', (e) => {
    if (!pressed.has(e.code)) return
    advance()
    // Very quick taps still give precise, visible keyboard nudges.
    const extra = Math.max(0, 0.055 - (performance.now() - pressed.get(e.code)) * 0.001)
    if (extra) {
      const rate = down('ShiftLeft') || down('ShiftRight') ? 8.7 : 3.85
      const delta = extra * rate
      if (e.code === 'KeyW') panY += delta
      if (e.code === 'KeyS') panY -= delta
      if (e.code === 'KeyD') panX += delta
      if (e.code === 'KeyA') panX -= delta
      if (e.code === 'KeyQ') lift = Math.max(0, lift - delta)
      if (e.code === 'KeyE') lift = Math.min(32, lift + delta)
      if (e.code === 'ArrowRight') yaw += extra * 1.52
      if (e.code === 'ArrowLeft') yaw -= extra * 1.52
      if (e.code === 'ArrowUp') pitch = Math.min(1.47, pitch + extra * 1.17)
      if (e.code === 'ArrowDown') pitch = Math.max(-1.47, pitch - extra * 1.17)
    }
    pressed.delete(e.code)
  })
  window.addEventListener('blur', stop)
  document.addEventListener('visibilitychange', stop)
  function integrate(dt) {
    const prev = { ...p }
    const k = 1 - Math.exp(-dt * 14)
    const fast = down('ShiftLeft') || down('ShiftRight')
    const speed = fast ? 8.7 : 3.85
    yaw += (down('ArrowRight') - down('ArrowLeft')) * dt * 1.52
    pitch = clamp(pitch + (down('ArrowUp') - down('ArrowDown')) * dt * 1.17, -1.47, 1.47)
    const blend = 1 - Math.exp(-dt * 26)
    p.yaw = Math.abs(yaw - p.yaw) < 0.00015 ? yaw : mix(p.yaw, yaw, blend)
    p.pitch = Math.abs(pitch - p.pitch) < 0.00015 ? pitch : mix(p.pitch, pitch, blend)
    let side = down('KeyD') - down('KeyA') + stepX
    let forward = down('KeyW') - down('KeyS') + stepZ
    const len = Math.max(1, Math.hypot(side, forward))
    const s = Math.sin(p.yaw),
      c = Math.cos(p.yaw)
    let tx = ((s * forward + c * side) * speed) / len,
      tz = ((-c * forward + s * side) * speed) / len
    if (goal) {
      const d = Math.hypot(goal.x - p.x, goal.z - p.z)
      const v = Math.min(6.7, d * 5) / Math.max(0.09, d)
      tx = (goal.x - p.x) * v
      tz = (goal.z - p.z) * v
      if (d < 0.1) goal = null
    }
    velocityX = mix(velocityX, tx, k)
    velocityZ = mix(velocityZ, tz, k)
    if (Math.abs(velocityX) < 0.001) velocityX = 0
    if (Math.abs(velocityZ) < 0.001) velocityZ = 0
    const f = scroll * k + panY
    const dx = velocityX * dt + f * s + panX * c,
      dz = velocityZ * dt - f * c + panX * s
    scroll -= scroll * k
    if (Math.abs(scroll) < 0.001) scroll = 0
    panX = panY = 0
    const vertical = down('KeyE') - down('KeyQ')
    const start = walkHeight(prev.x, prev.z)
    lift = clamp(lift + vertical * speed * dt, 0, 32 - start)
    if (dx || dz) {
      constrain(p, world.obstacles, dx, dz)
      // Preserve absolute altitude while flying over steps and the seawall.
      if (start + lift >= 1.17 && lift > 0) {
        lift = Math.max(0, lift + start - walkHeight(p.x, p.z))
      }
      if (goal && Math.hypot(prev.x - p.x, prev.z - p.z) < Math.hypot(dx, dz) * 0.11) goal = null
    }
    const { floor, ceiling } = clearance(p, world.obstacles)
    const ground = walkHeight(p.x, p.z)
    lift = Math.min(lift, Math.max(0, ceiling - eye - ground))
    const y = Math.min(ceiling, eye + Math.max(floor, ground + lift))
    p.y = Math.abs(y - p.y) < 0.001 ? y : mix(p.y, y, 1 - Math.exp(-dt * 16))
    return Object.keys(p).some((key) => p[key] !== prev[key])
  }
  // Integrate up to key transitions as well as frames. Even a press and release
  // that both arrived during a slow render get their real movement interval.
  function advance() {
    const now = performance.now()
    let dt = Math.min(0.72, (now - lastInput) / 1000)
    lastInput = now
    if (blocked) return
    let moved = false
    while (dt > 0) {
      const step = Math.min(dt, 1 / 30)
      moved = integrate(step) || moved
      dt -= step
    }
    if (moved) {
      changed = true
      sync()
    }
  }
  function tick() {
    advance()
    const result = changed
    changed = false
    return result
  }
  return {
    pose: p,
    go,
    stop,
    tick,
    setBlocked(value) {
      blocked = value
      if (value) stop()
    },
    faceNorth() {
      yaw = p.yaw + Math.atan2(Math.sin(-Math.PI / 2 - p.yaw), Math.cos(-Math.PI / 2 - p.yaw))
      pitch = 0.035
    },
  }
}
