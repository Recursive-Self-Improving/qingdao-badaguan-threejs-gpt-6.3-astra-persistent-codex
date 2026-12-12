import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const out = path.join(root, 'release')
const bytes = (file) => readFile(path.join(dist, file))
const read = async (file) => (await bytes(file)).toString()
const mime = {
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.bin': 'application/octet-stream',
  '.webp': 'image/webp',
}
const data = async (file) =>
  'data:' + mime[path.extname(file)] + ';base64,' + (await bytes(file)).toString('base64')

let html = await read('index.html')
const script = html.match(/<script [^>]*src="([^"]+\.js)"[^>]*><\/script>/)
const styles = html.match(/<link [^>]*href="([^"]+\.css)"[^>]*>/)
if (!script || !styles) throw new Error('Production assets missing from index.html')
const js = await read(script[1])
let css = await read(styles[1])
// Inline every Vite-emitted font and loading cover in the CSS.
for (const [, raw] of css.matchAll(/url\(([^)]+)\)/g)) {
  const value = raw.replace(/["']/g, '')
  if (value.startsWith('data:')) continue
  const file = path.posix.normalize(path.posix.join(path.posix.dirname(styles[1]), value))
  if (file.startsWith('../') || !mime[path.extname(file)]) throw Error('Unknown asset ' + value)
  css = css.replaceAll('url(' + raw + ')', 'url(' + (await data(file)) + ')')
}
const images = {}
for (const name of await readdir(path.join(dist, 'maps'))) images[name] = await data('maps/' + name)
const notes = []
for (const file of [
  'credits.txt',
  'three-LICENSE.txt',
  'fonts/notosanstc-OFL.txt',
  'fonts/notoseriftc-OFL.txt',
  'fonts/notosanssc-OFL.txt',
])
  notes.push(await read(file))

html = html
  .replace(/\s*<link\s+rel="preload"[^>]+>/g, '')
  .replaceAll('./emblem.svg', await data('emblem.svg'))
  .replace(styles[0], () => '<style>' + css + '</style>')
  .replace(
    script[0],
    () =>
      '<script type="application/json" id="maps-inline">' +
      JSON.stringify(images) +
      '</script>\n' +
      '<script type="module">' +
      js.replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
  .replace(
    '</body>',
    () => '<script type="text/plain" id="licenses">' + notes.join('\n\n') + '</script>\n</body>',
  )
await mkdir(out, { recursive: true })
const output = path.join(out, 'Badaguan.html')
await writeFile(output, html)
console.log('Created ' + output + ' (' + (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB)')
