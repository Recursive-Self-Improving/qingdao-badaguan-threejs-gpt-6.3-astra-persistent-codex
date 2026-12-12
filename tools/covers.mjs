import { writeFile } from 'node:fs/promises'
import { launchBrowser, previewDev } from './browser.mjs'

// Use the real opening camera to make the two brief loading backgrounds.
const dev = await previewDev()
let browser
try {
  await dev.listen()
  browser = await launchBrowser()
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce' })
  await page.goto(dev.resolvedUrls.local[0])
  await page.waitForFunction(() => document.body.dataset.ready === 'true', undefined, { timeout: 60000 })
  const covers = []
  for (const [name, width, height] of [
    ['wide', 1600, 1000],
    ['tall', 756, 1584],
  ]) {
    await page.setViewportSize({ width, height })
    const encoded = await page.evaluate(() => {
      const { renderer, camera, world, places, goto, render } = window.survey
      render.resize()
      goto(places[0])
      world.update(0, camera.position)
      render.draw(true, performance.now(), 0, true)
      return renderer.domElement.toDataURL('image/webp', 0.84)
    })
    if (!encoded.startsWith('data:image/webp')) throw new Error('Expected WebP canvas export')
    covers.push([name, Buffer.from(encoded.split(',')[1], 'base64')])
  }
  for (const [name, bytes] of covers) {
    await writeFile('public/arrival-' + name + '.webp', bytes)
    console.log('Saved', name, bytes.length)
  }
} finally {
  await browser?.close()
  await dev.close()
}
