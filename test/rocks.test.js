import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

// Texture seams have distinct UVs but share a point on the surface.
// Merge only the positions when looking for single-sided boundary edges.
test('all four coastal meshes have valid indices and submerged rims', () => {
  for (const kind of ['coast_rocks_03', 'coast_land_rocks_02']) {
    for (const suffix of ['', '_small']) {
      const file = kind + suffix + '.bin'
      const data = readFileSync(new URL('../public/maps/' + file, import.meta.url))
      const n = data.readUInt32LE(0)
      const start = 4 + 20 * n
      assert.ok(n > 0 && start < data.length)
      assert.equal((data.length - start) % 6, 0)
      const unique = new Map()
      const vertex = Array.from({ length: n }, (_, i) => {
        const xyz = [0, 1, 2].map((j) => data.readFloatLE(4 + i * 12 + j * 4))
        assert.ok(xyz.every(Number.isFinite))
        const key = xyz.map((x) => Math.round(x * 10000)).join(',')
        if (!unique.has(key)) unique.set(key, i)
        return unique.get(key)
      })
      const edges = new Map()
      for (let offset = start; offset < data.length; offset += 6) {
        const ids = [0, 2, 4].map((byte) => vertex[data.readUInt16LE(offset + byte)])
        assert.ok(ids.every(Number.isInteger))
        for (let i = 0; i < 3; i++) {
          const a = ids[i],
            b = ids[(i + 1) % 3]
          const key = Math.min(a, b) * n + Math.max(a, b)
          edges.set(key, 1 + (edges.get(key) ?? 0))
        }
      }
      for (const [key, count] of edges) {
        if (count !== 1) continue
        for (const i of [Math.floor(key / n), key % n]) {
          assert.ok(data.readFloatLE(8 + i * 12) < -0.1, file + ' has an exposed edge at vertex ' + i)
        }
      }
    }
  }
})
