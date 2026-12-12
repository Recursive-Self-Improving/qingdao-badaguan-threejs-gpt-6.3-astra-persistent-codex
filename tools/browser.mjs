import { chromium } from 'playwright'
import { createServer } from 'vite'

// Every check launches a single browser and closes it from its finally block.
export function launchBrowser() {
  return chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'],
  })
}

export function previewDev() {
  return createServer({
    cacheDir: 'node_modules/.vite-check',
    server: {
      host: '127.0.0.1',
      port: Number(process.env.PORT) || 0,
      strictPort: true,
      open: false,
      hmr: false,
    },
  })
}
