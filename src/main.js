import * as THREE from 'three'
import { places } from './plan.js'
import { composer } from './composer.js'
import { landscape } from './landscape.js'
import { walker } from './walk.js'
import { interfaceFor } from './ui.js'
import './style.css'

async function start() {
  const canvas = document.getElementById('view')
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const camera = new THREE.PerspectiveCamera(54, 1, 0.083, 1400)
  const world = await landscape(renderer)
  const render = composer(renderer, camera, world)
  let clock = 0
  let animatedRevision = -1
  function updateScene() {
    world.update(clock, camera.position)
    animatedRevision = world.revision
  }

  function snapshot() {
    // A photo can follow a time change or a jump before the next animation frame.
    updateScene()
    render.draw(true, performance.now(), 0, true)
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  }
  const player = walker(canvas, camera, world, (p) => ui.moved(p))
  const ui = interfaceFor(player, world, snapshot)
  player.go(places[0])
  if (import.meta.env.DEV)
    window.survey = { render, camera, renderer, world, places, goto: player.go, player }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const panel = document.getElementById('panel')
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    if (panel.open) panel.close()
    player.stop()
    document.body.dataset.ready = 'lost'
    const message = document.getElementById('toast')
    message.textContent = '景觀暫停，正在恢復畫面'
    message.classList.add('active')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    world.setTime(world.period)
    render.resize()
    document.getElementById('toast').classList.remove('active')
    document.body.dataset.ready = 'true'
  })
  let previous = performance.now()
  function draw() {
    requestAnimationFrame(draw)
    if (document.hidden || !render.canDraw()) return
    const now = performance.now()
    const elapsed = Math.max(0, (now - previous) / 1000)
    const dt = Math.max(0.001, Math.min(0.115, elapsed))
    previous = now
    const freeze = reduced.matches || panel.open
    if (!freeze) clock += Math.min(0.35, elapsed)
    const moving = player.tick()
    // A stationary visitor using reduced motion still sees the right wildlife
    // and lights at dusk. Only the animation clock is paused.
    if (!freeze || moving || animatedRevision !== world.revision) updateScene()
    render.draw(moving, now, dt, false, freeze)
  }
  player.tick()
  updateScene()
  render.draw(true, previous, 0, true)
  requestAnimationFrame(function reveal() {
    if (!render.canDraw(true)) {
      requestAnimationFrame(reveal)
      return
    }
    const loading = document.getElementById('loading')
    loading.style.opacity = 0
    loading.style.pointerEvents = 'none'
    setTimeout(() => loading.remove(), 520)
    document.body.dataset.ready = 'true'
    draw()
  })
}

start().catch((e) => {
  console.error(e)
  document.body.dataset.ready = 'error'
  const loading = document.getElementById('loading')
  loading.removeAttribute('aria-label')
  loading.innerHTML =
    '<div>無法載入景觀</div><p>請確認瀏覽器已開啟 WebGL 2 與硬體加速。</p><button class="glass">重新載入</button>'
  loading.querySelector('button').onclick = () => location.reload()
})
