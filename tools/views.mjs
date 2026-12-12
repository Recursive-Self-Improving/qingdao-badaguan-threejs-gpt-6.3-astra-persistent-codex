import { launchBrowser, previewDev } from './browser.mjs'
import { mkdir, writeFile } from 'node:fs/promises'

const [width, height] = (process.env.SIZE || '1440x900').split('x').map(Number)
const dev = process.env.URL ? null : await previewDev()
const shots = process.argv.slice(2)
const dir = process.env.SHOTS || '.checks'
await mkdir(dir, { recursive: true })
let browser
try {
  await dev?.listen()
  const url = process.env.URL || dev.resolvedUrls.local[0]
  browser = await launchBrowser()
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: Number(process.env.DPR || 1),
  })
  page.on('console', (m) => {
    if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 1200))
  })
  page.on('pageerror', (e) => console.error('Page error', e))
  page.on('requestfailed', (r) => console.warn('Failed to fetch', r.url(), r.failure()))
  console.time('Load')
  await page.goto(url)
  await page.waitForFunction(() => document.body.dataset.ready, undefined, { timeout: 45000 })
  const status = await page.getAttribute('body', 'data-ready')
  if (status === 'error') throw Error('Could not start scene')
  console.timeEnd('Load')
  await page.evaluate(() => document.fonts.ready)
  console.log(
    await page.evaluate(() => ({
      calls: window.survey?.renderer.info.render,
      heap: performance.memory?.usedJSHeapSize,
      meshes: window.survey?.world.static.children.length,
    })),
  )
  for (const shot of shots.length ? shots : ['0']) {
    const [name, view, time] = shot.includes(':') ? shot.split(':') : [shot, shot, null]
    await page.evaluate(
      ([view, time]) => {
        const s = window.survey
        if (!s) return
        if (time) s.world.setTime(Number(time))
        if (view?.includes(',')) {
          const [x, z, height, yaw, pitch] = view.split(',').map(Number)
          s.goto({ x, z, height, yaw, pitch })
        } else if (s.places[view]) s.goto(s.places[view])
      },
      [view, time],
    )
    if (process.env.RAW) {
      const img = await page.evaluate(() => {
        const { renderer, world } = window.survey
        world.update(10, window.survey.camera.position)
        window.survey.render.draw(true, performance.now(), 0, true)
        return renderer.domElement.toDataURL('image/jpeg', 0.945)
      })
      await writeFile(dir + '/' + name + '.jpg', Buffer.from(img.split(',')[1], 'base64'))
    } else {
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      )
      await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 94, timeout: 60000 })
    }
    console.log('Saved', name)
  }
} finally {
  await browser?.close()
  await dev?.close()
}
