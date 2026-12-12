import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: {
    watch: { ignored: ['**/.checks/**', '**/.research/**', '**/release/**'] },
  },
  build: {
    // The WebGL renderer is shared by all viewpoints and the offline export.
    modulePreload: false,
    chunkSizeWarningLimit: 675,
  },
})
