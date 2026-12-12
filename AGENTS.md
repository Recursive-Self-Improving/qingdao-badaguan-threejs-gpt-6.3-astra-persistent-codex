# Project notes

## Lessons

- Use `npm run dev` for the local Vite server and `npm run build` for the static site. This project pins Three.js r187. On this host the default Node path can be stale. Use an installed Node 22.12+ or 24 runtime.
- Browser checks share the machine's two slots. Follow the user's heavy-gate instructions. Use an explicit absolute project directory, one browser per process, and close it in `finally`.
- Coordinates are in metres, with Y up, north towards negative X and east towards negative Z. The route uses compressed, approximate distances inspired by Badaguan.
- GPU materials receive display-space colours. Cutout canvases have premultiplied alpha, so the leaf shader divides by alpha after discarding transparent pixels. This avoids black borders on mipmapped leaves.
- The coast mesh files contain a little-endian uint32 vertex count, float32 XYZ positions, float32 UVs and uint16 triangle indices. Their UVs account for the difference between glTF and the texture loader.
- The static colour and depth targets must be rebuilt together after camera, sun or viewport changes. Waves, birds and particles draw against that depth buffer. Capture a fresh frame before exporting a PNG.
- Keep the pier geometry, map, shoreline and walk constraints aligned through the coordinates in `src/plan.js`. Geography and camera clearances are covered by `npm test`.
- On software WebGL, animation frames can be queued much faster than the GPU presents them. Use the nonblocking fences in `src/composer.js`, integrate input at key transitions, and wait for the intended camera orientation in tests.
- A tiled SVG pattern inside the map clipped part of the surrounding dialog on Chromium. Use the single path of wave strokes and check screenshots at both desktop and mobile sizes.
- Use `npm run offline` to build the single-file edition. The release check serves `dist` on an ephemeral loopback port under a subpath and separately loads the HTML directly in an offline context. Browser checks use a separate Vite cache to avoid invalidating the running development server.
- Use Node 24 via `.nvmrc` for this project. The lockfile pins Vite 8.4.2 and Playwright 1.66.0. If the matching downloaded browser is absent, set `CHROME_BIN` to an installed Chromium executable for a gated test.
- The local Noto TC fonts contain subsets for the interface. The Noto SC subset is only for the in-scene street signs. Add glyphs to the corresponding subset if UI copy or signage changes, and wait for `document.fonts.load` before drawing the sign atlas.
- Regenerate both `public/arrival-*.webp` backgrounds with the gated `npm run covers` command after changing the opening scene. These files are renders from the real camera, used only while WebGL prepares the first frame.
- A paused animation clock still needs a scene update when the time preset changes. Keep revision invalidation separate from camera motion, including in reduced-motion mode and when capturing a photograph.
- In the stationary view, the multisampled scene target must clear to transparent black. Its alpha carries fractional edge coverage for the separate sky layer. Advancing the sky about twice per second keeps clouds moving without rendering the buildings again.
- Match distant tree roots to the actual triangulated hillside with `bankPoint` in `src/headland.js`. Sampling the original continuous profile ignores vertex jitter and can leave trunks above the ground.
- Weld equal XYZ positions across UV seams when finding a coastal mesh's open rim. Keep those vertices below the trough and leave padding in `reefArea` so the final row of foam does not repeat across open water. The release includes two resolutions of each mesh.
