import { launchBrowser, previewDev } from './browser.mjs'
import { strict as assert } from 'node:assert'
import { mkdir } from 'node:fs/promises'

const shots = process.env.SHOTS || '.checks'
await mkdir(shots, { recursive: true })
const dev = await previewDev()
let browser
try {
  await dev.listen()
  browser = await launchBrowser()
  const page = await browser.newPage({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 1.55,
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(dev.resolvedUrls.local[0])
  await page.waitForSelector('#loading', { state: 'detached', timeout: 60000 })
  const pose = () => page.evaluate(() => ({ ...window.survey.player.pose }))
  const screenshot = async (name) => {
    await page.waitForTimeout(650)
    await page.screenshot({ path: shots + '/' + name + '.jpg', quality: 94 })
  }
  await screenshot('phone-start')
  const s = await page.context().newCDPSession(page)
  const touch = (type, ...fingers) =>
    s.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: fingers.map(([x, y], id) => ({ x, y, id: id + 1 })),
    })
  const start = await pose()
  await touch('touchStart', [81, 554])
  await touch('touchStart', [81, 554], [314, 429])
  await touch('touchMove', [81, 485], [253, 383])
  await page.waitForTimeout(960)
  await screenshot('joystick')
  await touch('touchEnd')
  await page.waitForTimeout(350)
  const end = await pose()
  console.log({ start, end })
  assert.ok(end.z < start.z - 0.88 && end.yaw < start.yaw - 0.09 && end.pitch > start.pitch + 0.06)
  assert.ok(!(await page.isVisible('#joystick')))
  console.log('PASS Two fingers separate movement and view control')
  await touch('touchStart', [224, 477])
  await touch('touchStart', [224, 477], [312, 428])
  await touch('touchMove', [224, 390], [312, 341])
  await touch('touchEnd')
  await page.waitForFunction((y) => window.survey.player.pose.y > y + 1.15, end.y)
  const raised = await pose()
  assert.ok(raised.y > end.y + 1.15 && Math.abs(raised.yaw - end.yaw) < 0.04)
  console.log('PASS Two fingers on the right adjust height')
  await page.tap('#map')
  await screenshot('phone-map')
  await page.tap('.map-pin[data-go="3"]')
  await screenshot('phone-sand')
  assert.ok((await pose()).z > 86)
  console.log('PASS Tap navigation')
  await page.tap('#time')
  await screenshot('phone-times')
  assert.ok(
    await page.evaluate(() =>
      [...document.querySelectorAll('#times button')].every(
        (b) =>
          b.offsetHeight <= 54 &&
          b.scrollWidth <= b.offsetWidth &&
          b.getBoundingClientRect().right <= innerWidth,
      ),
    ),
  )
  console.log('PASS Time choices fit within the menu')
  await page.tap('#times button[data-index="3"]')
  await screenshot('phone-moon')
  await page.tap('#photo')
  await page.waitForSelector('.save')
  await screenshot('phone-photo')
  await page.tap('dialog .close')
  await page.tap('#instructions')
  await screenshot('phone-help')
  await page.tap('dialog .close')
  for (const [width, height] of [
    [320, 568],
    [360, 780],
    [568, 320],
    [844, 390],
    [1024, 768],
    [1080, 685],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(350)
    const collisions = await page.evaluate(() => {
      const check = (
        selectors,
        boxes = selectors.map((s) => document.querySelector(s).getBoundingClientRect()),
      ) => {
        const failures = []
        for (let i = 0; i < boxes.length; i++) {
          const a = boxes[i]
          if (a.left < 0 || a.right > innerWidth || a.top < 0 || a.bottom > innerHeight)
            failures.push(selectors[i] + ' clipped')
          for (let j = i + 1; j < boxes.length; j++) {
            const b = boxes[j]
            if (
              Math.min(a.right, b.right) > Math.max(a.left, b.left) + 0.5 &&
              Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 0.5
            )
              failures.push(selectors[i] + ' overlaps ' + selectors[j])
          }
        }
        return failures
      }
      return check([
        '.brand',
        '#time',
        '#sound',
        '#full',
        '#photo',
        '#place',
        '#prev',
        '#next',
        '#instructions',
        '#map',
        '#compass',
      ])
    })
    console.log(width, height, collisions)
    assert.deepEqual(collisions, [])
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await dev.close()
}
