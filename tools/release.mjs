import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
import { launchBrowser } from './browser.mjs'

const site = path.resolve('dist')
const file = pathToFileURL(path.resolve(process.env.PAGE || 'release/Badaguan.html')).href
const shots = process.env.SHOTS || '.checks'
await mkdir(shots, { recursive: true })
const types = {
  '.html': 'text/html;charset=utf-8',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.bin': 'application/octet-stream',
}

// Serve the built assets under a subdirectory so a root-relative dependency fails.
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1')
    if (!url.pathname.startsWith('/walk/')) throw Error()
    const file = path.resolve(site, url.pathname.slice(6) || 'index.html')
    if (!file.startsWith(site + path.sep)) throw Error()
    const content = await readFile(file)
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' })
    res.end(content)
  } catch {
    res.writeHead(404)
    res.end()
  }
})
const errors = []
async function visit(browser, url, offline) {
  const page = await browser.newPage({ offline, viewport: { width: 1536, height: 960 } })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 512))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url().slice(0, 180))
  })
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 180)))
  const remote = []
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) remote.push(r.url())
  })
  const snap = async (name) =>
    page.screenshot({ path: shots + '/' + name + '.jpg', quality: 96, timeout: 60000 })
  const ready = () =>
    page.waitForFunction(() => document.body.dataset.ready === 'true', null, { timeout: 60000 })
  const travel = async (index, title, name) => {
    await page.keyboard.press(String(index + 1))
    await page.waitForFunction((title) => document.getElementById('place-name').textContent === title, title)
    await page.waitForTimeout(1290)
    await snap(name)
  }
  const time = async (period) => {
    await page.click('#time')
    await page.click('#times [data-index="' + period + '"]')
    await page.waitForTimeout(2120)
  }
  console.time(offline ? 'file' : 'site')
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  if (!offline) await snap('arrival')
  await ready()
  await page.waitForSelector('#loading', { state: 'detached' })
  await page.evaluate(() => document.fonts.ready)
  console.timeEnd(offline ? 'file' : 'site')
  const complete = await page.evaluate(() => {
    const canvas = document.getElementById('view')
    return (
      !window.survey &&
      canvas.width > 1300 &&
      canvas.height > 820 &&
      !!canvas.getContext('webgl2') &&
      document.fonts.check('600 30px Harbour', '青島八大關') &&
      document.fonts.check('600 81px Street', '居庸关路') &&
      [...document.images].every((img) => img.naturalWidth > 0)
    )
  })
  assert.ok(complete, 'Production scene and bundled fonts loaded')
  if (!offline) {
    await snap('site')
    const supported = await page.evaluate(() => {
      const ext = document.getElementById('view').getContext('webgl2').getExtension('WEBGL_lose_context')
      if (!ext) return false
      window.restore = () => ext.restoreContext()
      ext.loseContext()
      return true
    })
    if (supported) {
      await page.waitForFunction(() => document.body.dataset.ready === 'lost')
      await page.evaluate(() => window.restore())
      await ready()
      await page.waitForTimeout(2050)
      await snap('restored')
      await page.keyboard.press('p')
      await page.waitForSelector('a.save')
      const bytes = await page.evaluate(
        async () => (await (await fetch(document.querySelector('a.save').href)).blob()).size,
      )
      assert.ok(bytes > 500000, 'The restored scene contains detail')
      console.log('PASS Context recovery')
    }
    console.log('PASS Static site under /walk/')
  } else {
    await snap('preview')
    await page.keyboard.press('m')
    await page.waitForSelector('.you')
    await page.waitForTimeout(420)
    await snap('offline-map')
    assert.equal(await page.locator('.destination').count(), 4)
    await page.keyboard.press('Escape')
    await travel(1, '居庸關路', 'offline-lane')
    await travel(2, '公主樓', 'offline-princess')
    await travel(3, '第二海水浴場', 'offline-sand')
    await page.evaluate(() => {
      document.getElementById('time').click()
      document.querySelector('#times [data-index="2"]').click()
      document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', key: 'r', bubbles: true }))
    })
    await page.waitForTimeout(2450)
    await snap('offline-sunset')
    await page.keyboard.press('m')
    await page.waitForSelector('.you')
    const left = await page.evaluate(() => parseFloat(document.querySelector('.you').style.left))
    assert.ok(left > 24 && left < 27, 'The rapid sunset and travel actions both reached the scene')
    await page.keyboard.press('Escape')
    await time(3)
    await travel(0, '花石樓', 'offline-night')
    await time(0)
    await snap('offline-morning')
    await page.keyboard.press('p')
    await page.waitForSelector('.save')
    const png = await page.evaluate(async () => {
      const img = document.querySelector('#panel-content img')
      await img.decode()
      return [img.naturalWidth, img.naturalHeight, document.querySelector('.save').download]
    })
    assert.deepEqual(png, [1536, 960, '青島八大關-花石樓-清晨.png'])
    assert.deepEqual(remote, [])
    console.log('PASS Offline navigation, time, map, photo and zero network requests')
  }
  await page.close()
}
async function unsupportedGraphics(browser) {
  const page = await browser.newPage({ offline: true, viewport: { width: 390, height: 844 } })
  // Simulate an unavailable WebGL 2 context without changing the host's settings.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...args)
    }
  })
  await page.goto(file)
  await page.waitForSelector('body[data-ready="error"] #loading button:visible')
  assert.match(await page.textContent('#loading p'), /WebGL 2/)
  await page.screenshot({ path: shots + '/no-gl.jpg', quality: 90 })
  const reload = page.waitForEvent('load')
  await page.click('#loading button')
  await reload
  await page.waitForSelector('#loading button:visible')
  await page.close()
  console.log('PASS No-WebGL notice and reload')
}

let browser
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  browser = await launchBrowser()
  await visit(browser, 'http://127.0.0.1:' + server.address().port + '/walk/', false)
  await visit(browser, file, true)
  await unsupportedGraphics(browser)
  assert.deepEqual(errors, [])
  console.log('PASS No resource, graphics or script errors')
} finally {
  await browser?.close()
  server.close()
}
