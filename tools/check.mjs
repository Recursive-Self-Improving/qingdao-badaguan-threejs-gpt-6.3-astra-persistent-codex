import { launchBrowser, previewDev } from './browser.mjs'
import { mkdir, readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

const dir = process.env.SHOTS || '.checks'
await mkdir(dir, { recursive: true })
const dev = await previewDev()
let browser
try {
  await dev.listen()
  const url = dev.resolvedUrls.local[0]
  browser = await launchBrowser()
  const errors = []
  const page = await browser.newPage({ viewport: { width: 1380, height: 840 }, acceptDownloads: true })
  const pose = () => page.evaluate(() => ({ ...window.survey.player.pose }))
  const screenshot = async (name) => {
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((a) => a.playState === 'running' && a.effect.getTiming().iterations === 1)
          .map((a) => a.finished.catch(() => {})),
      ),
    )
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
    )
    await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 93, timeout: 60000 })
  }
  const settle = () =>
    page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
        ),
    )
  const assertOk = (result, name) => {
    assert.ok(result, name)
    console.log('PASS', name)
  }
  const press = async (key, duration = 700) => {
    await page.keyboard.down(key)
    await page.waitForTimeout(duration)
    await page.keyboard.up(key)
    await settle()
  }
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    if (m.type() === 'warning' || m.type() === 'error') console.log(m.type(), m.text().slice(0, 512))
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  page.on('requestfailed', (r) => errors.push(r.url() + ' ' + r.failure()?.errorText))
  console.time('Load')
  await page.goto(url)
  await page.waitForFunction(() => document.body.dataset.ready === 'true', undefined, { timeout: 60000 })
  await page.waitForSelector('#loading', { state: 'detached' })
  console.timeEnd('Load')
  await page.evaluate(() => document.fonts.ready)
  await settle()
  await screenshot('initial')
  const start = await pose()
  await page.waitForTimeout(600)
  await press('w', 1300)
  const after = await pose()
  assertOk(after.z < start.z - 0.85, 'Walk towards the villa')
  await press('d')
  assertOk((await pose()).x > after.x + 0.4, 'Strafe')
  await press('e')
  assertOk((await pose()).y > after.y + 0.5, 'Raise viewpoint')
  await press('q')
  await press('ArrowRight')
  const turn = await pose()
  assertOk(turn.yaw > after.yaw + 0.1, 'Keyboard yaw')
  await page.mouse.move(800, 390)
  await page.mouse.down()
  await page.mouse.move(614, 478, { steps: 5 })
  await page.mouse.up()
  await settle()
  const drag = await pose()
  assertOk(drag.yaw < turn.yaw - 0.22 && drag.pitch < turn.pitch - 0.08, 'Mouse drag look')
  await page.mouse.wheel(0, -150)
  await page.waitForTimeout(800)
  const wheel = await pose()
  assertOk(Math.hypot(wheel.x - drag.x, wheel.z - drag.z) > 0.52, 'Mouse wheel')
  await page.keyboard.press('r')
  await page.waitForTimeout(780)
  await page.mouse.move(655, 500)
  const baseHeight = (await pose()).y
  await page.mouse.down({ button: 'middle' })
  await page.mouse.move(655, 398, { steps: 4 })
  await page.mouse.up({ button: 'middle' })
  await page.waitForFunction((y) => window.survey.player.pose.y > y + 1.6, baseHeight)
  assertOk((await pose()).y > baseHeight + 1.6, 'Mouse elevation')
  const beforePan = await pose()
  await page.mouse.down({ button: 'right' })
  await page.mouse.move(752, 398, { steps: 4 })
  await page.mouse.up({ button: 'right' })
  await page.waitForFunction((x) => window.survey.player.pose.x > x + 0.83, beforePan.x)
  assertOk((await pose()).x > beforePan.x + 0.83, 'Mouse pan')
  await page.keyboard.press('r')
  await page.waitForTimeout(780)
  await settle()
  await page.mouse.click(737, 637)
  await page.waitForTimeout(1100)
  assertOk((await pose()).z < start.z - 0.75, 'Ground click')
  await page.click('#map')
  await page.waitForSelector('dialog[open]')
  await screenshot('guide')
  await page.click('.destination[data-go="1"]')
  await page.waitForTimeout(840)
  await settle()
  assertOk((await pose()).x < -14, 'Map travel')
  await screenshot('visit-ginkgo')
  await page.click('#next')
  await page.waitForTimeout(750)
  await settle()
  assertOk((await page.textContent('#place-name')) === '公主樓', 'Next place')
  await screenshot('visit-princess')
  await page.keyboard.press('4')
  await page.waitForTimeout(770)
  await settle()
  assertOk((await pose()).z > 85, 'Beach shortcut')
  await page.click('#time')
  await page.waitForSelector('#times:visible')
  await screenshot('times')
  assertOk(
    await page.evaluate(() =>
      [...document.querySelectorAll('#times button')].every(
        (b) => b.offsetHeight <= 54 && b.scrollWidth <= b.offsetWidth,
      ),
    ),
    'Time menu fits',
  )
  await page.click('#times [data-index="2"]')
  await page.waitForTimeout(700)
  await settle()
  assertOk(await page.evaluate(() => window.survey.world.light.values.uWarmth.value === 1), 'Sunset lighting')
  await screenshot('visit-sunset')
  await page.click('#sound')
  await page.waitForFunction(() => document.getElementById('sound').getAttribute('aria-pressed') === 'true')
  await page.click('#sound')
  await page.waitForFunction(() => document.getElementById('sound').getAttribute('aria-pressed') === 'false')
  console.log('PASS Sound')
  await page.click('#photo')
  await page.waitForSelector('.save')
  await screenshot('photo')
  const get = page.waitForEvent('download')
  await page.click('.save')
  const photo = await get
  const buffer = await readFile(await photo.path())
  assertOk(buffer.readUInt32BE(16) >= 1300, 'PNG photo')
  await page.keyboard.press('Escape')
  await page.click('#instructions')
  await screenshot('instructions')
  await page.keyboard.press('Escape')
  await page.keyboard.press('h')
  assertOk(!(await page.isVisible('.top')), 'Hide controls')
  await page.keyboard.press('Escape')
  await page.click('#compass')
  await page.waitForFunction(
    () => Math.cos(window.survey.player.pose.yaw + Math.PI * 0.5) > 0.999,
    undefined,
    { timeout: 5000 },
  )
  assertOk(Math.cos((await pose()).yaw + Math.PI * 0.5) > 0.999, 'Compass north')
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await page.click('#full')
    await page.waitForFunction(() => !!document.fullscreenElement)
    await page.click('#full')
    await page.waitForFunction(() => !document.fullscreenElement)
    console.log('PASS Fullscreen')
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.keyboard.press('1')
  await page.waitForTimeout(740)
  await settle()
  await screenshot('portrait-dusk')
  await page.click('#map')
  await screenshot('portrait-guide')
  await page.click('.map-pin[data-go="0"]')
  await page.waitForTimeout(740)
  await page.click('#time')
  await page.click('#times [data-index="1"]')
  await page.waitForTimeout(680)
  await settle()
  await screenshot('portrait')
  assertOk(
    await page.evaluate(() => {
      const r = document.getElementById('view').getBoundingClientRect()
      return r.left === 0 && r.right === innerWidth && r.top === 0 && r.bottom === innerHeight
    }),
    'Portrait canvas covers the viewport after keyboard focus changes',
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.keyboard.press('4')
  await page.waitForFunction(() => window.survey.world.dynamic.getObjectByName('沙灘海鷗').visible)
  const before = await pose()
  const frozen = await page.evaluate(() => window.survey.world.light.values.uTime.value)
  // Vary cloud time alone. The cached buildings and camera stay in place.
  const drift = await page.evaluate(() => {
    const { renderer, render, world } = window.survey
    const clock = world.light.values.uTime
    const start = clock.value
    const gl = renderer.getContext()
    const sample = (time) => {
      clock.value = time
      render.draw(false, performance.now(), 0, true)
      const pixels = new Uint8Array(100 * 72 * 4)
      gl.readPixels(152, 620, 100, 72, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return pixels
    }
    const a = sample(start)
    const b = sample(start + 50)
    sample(start)
    return a.reduce((n, c, i) => n + (Math.abs(c - b[i]) > 4 ? 1 : 0), 0)
  })
  assertOk(drift > 500, 'Clouds advance independently of the cached landscape')
  await page.click('#time')
  await page.click('#times [data-index="3"]')
  await page.waitForFunction(() => !window.survey.world.dynamic.getObjectByName('沙灘海鷗').visible)
  await settle()
  assert.deepEqual(await pose(), before)
  assert.equal(await page.evaluate(() => window.survey.world.light.values.uTime.value), frozen)
  assertOk(
    await page.evaluate(() => window.survey.world.period === 3),
    'Reduced motion freezes animation but updates the beach at night',
  )
  await screenshot('stationary-night')
  assert.deepEqual(errors, [])
  console.log('No script, resource or graphics errors')
} finally {
  await browser?.close()
  await dev.close()
}
