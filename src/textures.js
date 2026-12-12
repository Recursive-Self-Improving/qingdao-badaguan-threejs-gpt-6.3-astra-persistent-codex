import * as THREE from 'three'
import { TAU, randomSeed, clamp } from './geometry.js'

function canvasMap(size, paint, height = size) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = height
  const ctx = canvas.getContext('2d')
  paint(ctx, size, height)
  const map = new THREE.CanvasTexture(canvas)
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping
  map.premultiplyAlpha = true
  return map
}

// Small branches are painted into cutout cards. Each card is placed in 3D along a
// larger branch. Transparent borders keep the silhouettes clean in lower mip levels.
function bough(pine = false, ginkgo = false) {
  const random = randomSeed(pine ? 125 : 752252)
  return canvasMap(512, (c) => {
    c.lineCap = 'round'
    const stroke = (x, y, x2, y2, w, color) => {
      c.strokeStyle = color
      c.lineWidth = w
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x2, y2)
      c.stroke()
    }
    function leaf(x, y, t, k) {
      const l = random(17, 35) * k,
        w = l * random(0.26, 0.51)
      const g = random(154, 246)
      c.save()
      c.translate(x, y)
      c.rotate(t)
      c.fillStyle = 'rgb(' + g + ',' + g * random(0.91, 1.08) + ',' + g * random(0.75, 1.11) + ')'
      c.beginPath()
      c.moveTo(0, 0)
      if (ginkgo) {
        // Fan-shaped leaves with a shallow notch and radiating veins.
        c.moveTo(0, -l * 0.16)
        for (let i = -13; i <= 13; i++) {
          const t = i * 0.085
          const length = l * (1 - 0.18 * Math.abs(t) + (i % 2 ? 0.023 : 0) - (i === 0 ? 0.146 : 0))
          c.lineTo(Math.sin(t) * length * (0.31 + (w / l) * 0.6), -l * 0.16 - Math.cos(t) * length * 0.84)
        }
        c.lineTo(0, -l * 0.16)
      } else {
        c.bezierCurveTo(-w, -l * 0.28, -w * 0.75, -l * 0.78, 0, -l)
        c.bezierCurveTo(w, -l * 0.68, w * 0.69, -l * 0.16, 0, 0)
      }
      c.fill()
      stroke(0, 0, 0, -l * 0.82, 0.8, '#fffae070')
      if (ginkgo)
        for (const i of [-2, -1, 1, 2])
          stroke(0, -0.16 * l, i * l * 0.125, -l * (1.008 - Math.abs(i) * 0.152), 0.63, '#fff2bb66')
      c.restore()
    }
    function twig(x, y, angle, d, level) {
      let a = angle
      const count = level === 0 ? 6 : 4
      for (let i = 0; i < count; i++) {
        const s = d / count
        a += random(-0.23, 0.23)
        const nx = x + s * Math.sin(a),
          ny = y - s * Math.cos(a)
        if (nx < 31 || nx > 481 || ny < 37 || ny > 489) break
        stroke(x, y, nx, ny, 0.75 + level * 0.85, '#5a5348')
        if (level > 0) {
          twig(nx, ny, a + random(0.46, 1.37) * (i % 2 ? 1 : -1), d * random(0.38, 0.75), level - 1)
        } else if (pine) {
          for (let j = 0; j < 14; j++) {
            const t = a + random(-1.43, 1.43),
              l = random(13, 36),
              k = random(110, 251)
            stroke(
              nx,
              ny,
              nx + Math.sin(t) * l,
              ny - Math.cos(t) * l,
              random(1.7, 3.8),
              'rgb(' + k + ',' + k + ',' + k + ')',
            )
          }
        } else {
          leaf(nx, ny, a + random(-1.7, 0.1), random(0.6, 1.25))
          leaf(nx, ny, a + random(0.04, 1.8), random(0.64, 1.26))
        }
        x = nx
        y = ny
      }
    }
    for (let i = -2; i <= 2; i++) twig(256, 482, i * 0.39, random(245, 364), 2)
  })
}

// A whole tree silhouette for the distant hills. Reuse the branch texture at
// multiple scales so even the near edge of a grove reads as individual leaves.
function distantTree(branch) {
  const rand = randomSeed(6085)
  return canvasMap(1024, (c) => {
    c.lineCap = 'round'
    c.lineJoin = 'round'
    function limb(x, y, u, v, size) {
      c.strokeStyle = '#514336'
      c.lineWidth = size
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + (u - x) * 0.67, y + (v - y) * 0.31, u, v)
      c.stroke()
    }
    limb(510, 1024, 491, 692, 42)
    limb(491, 712, 533, 389, 27)
    for (let i = 0; i < 24; i++) {
      const t = i * 2.39996,
        d = rand(0.14, 1)
      const x = 512 + Math.cos(t) * d * 343,
        y = 372 + Math.sin(t) * d * 276
      limb(505, rand(526, 789), x, y, rand(5, 14))
      for (let j = 0; j < 6; j++) {
        c.save()
        c.translate(x + rand(-43, 43), y + rand(-41, 41))
        c.rotate(rand(-2, 2))
        const size = rand(78, 187)
        c.drawImage(branch.image, -size * 0.5, -size, size, size)
        c.restore()
      }
    }
    const shade = c.createLinearGradient(0, 0, 0, 969)
    shade.addColorStop(0, 'rgba(39,52,54,0)')
    shade.addColorStop(0.71, 'rgba(30,48,38,.51)')
    shade.addColorStop(1, 'rgba(20,29,25,.77)')
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 74; i++) {
      const x = rand(36, 981),
        y = rand(104, 809),
        size = rand(53, 182)
      const grad = c.createRadialGradient(x, y, 0, x, y, size)
      grad.addColorStop(0, 'rgba(24,38,29,.46)')
      grad.addColorStop(1, 'rgba(24,38,29,0)')
      c.fillStyle = grad
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    c.fillStyle = shade
    c.fillRect(0, 0, 1024, 1024)
  })
}

function wildflowers() {
  const r = randomSeed(7483)
  return canvasMap(256, (c) => {
    for (let i = 0; i < 34; i++) {
      const x = r(24, 232),
        y = r(30, 217)
      c.fillStyle = 'rgba(99,93,76,.8)'
      c.beginPath()
      c.moveTo(128, 255)
      c.lineTo(x - 1, y)
      c.lineTo(x + 1.5, y)
      c.fill()
      const s = r(0.45, 1.4)
      c.save()
      c.translate(x, y)
      c.scale(s, s * 0.8)
      for (let j = 0; j < 8; j++) {
        c.rotate(TAU / 8)
        const k = r(202, 255)
        c.fillStyle = 'rgb(' + k + ',' + k + ',' + k + ')'
        c.beginPath()
        c.ellipse(0, -6, 3, 7, 0, 0, TAU)
        c.fill()
      }
      c.fillStyle = '#ffb742'
      c.beginPath()
      c.arc(0, 0, 4, 0, TAU)
      c.fill()
      c.restore()
    }
  })
}
function blades() {
  const r = randomSeed(5625)
  return canvasMap(256, (c) => {
    for (let i = 0; i < 74; i++) {
      const x = r(39, 218),
        a = r(3, 250),
        h = r(51, 247)
      const grad = c.createLinearGradient(0, 253, 0, 253 - h)
      const k = r(147, 254)
      grad.addColorStop(0, '#383534')
      grad.addColorStop(1, 'rgb(' + k + ',' + k + ',' + k + ')')
      c.fillStyle = grad
      c.beginPath()
      c.moveTo(x, 256)
      c.quadraticCurveTo(x, 256 - h * 0.7, a, 256 - h)
      c.quadraticCurveTo(x + 7, 258 - h * 0.71, x + 6, 256)
      c.fill()
    }
  })
}
function fallenLeaves() {
  return canvasMap(256, (c) => {
    // Fan-shaped ginkgo leaf.
    c.strokeStyle = '#c19c60'
    c.lineWidth = 5
    c.beginPath()
    c.moveTo(122, 252)
    c.quadraticCurveTo(133, 222, 128, 171)
    c.stroke()
    c.fillStyle = '#fff5cf'
    c.beginPath()
    c.moveTo(128, 184)
    for (let i = 0; i <= 62; i++) {
      const t = (i - 31) * 0.045,
        l = 157 - 40 * Math.abs(t) + Math.sin(i * 3) * 3.2 - (i === 31 ? 31 : 0)
      c.lineTo(128 + Math.sin(t) * l, 184 - Math.cos(t) * l)
    }
    c.fill()
    c.lineWidth = 1.8
    c.strokeStyle = '#8c614650'
    for (let i = -14; i <= 14; i++) {
      const t = i * 0.092,
        l = 146 - 42 * Math.abs(t)
      c.beginPath()
      c.moveTo(128, 182)
      c.quadraticCurveTo(128 + Math.sin(t) * l * 0.51, 154, 128 + Math.sin(t) * l, 184 - Math.cos(t) * l)
      c.stroke()
    }
  })
}

export const signs = [
  '花石楼',
  '居庸关路',
  '公主楼',
  '山海关路',
  '第二海水浴场',
  '黄海路',
  '太平湾',
  '八大关',
]
function signAtlas() {
  const english = [
    'HUASHI VILLA',
    'JUYONGGUAN Rd',
    'PRINCESS VILLA',
    'SHANHAIGUAN Rd',
    'NO. 2 BATHING BEACH',
    'HUANGHAI Rd',
    'TAIPING BAY',
    'BADAGUAN',
  ]
  return canvasMap(1024, (c) => {
    signs.forEach((name, i) => {
      const street = i === 1 || i === 3 || i === 5
      c.save()
      c.translate((i % 2) * 512, Math.floor(i / 2) * 256)
      c.fillStyle = street ? '#2261b2' : '#243e39'
      c.beginPath()
      c.roundRect(5, 5, 502, 246, street ? 25 : 8)
      c.fill()
      c.lineWidth = street ? 8 : 4
      c.strokeStyle = street ? '#fcfcf8' : '#e5bf7d'
      c.beginPath()
      c.roundRect(14, 14, 484, 228, street ? 20 : 4)
      c.stroke()
      c.fillStyle = '#fffffc'
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.font =
        '600 ' + (name.length > 4 ? 61 : 81) + 'px Street, "WenQuanYi Zen Hei", "Microsoft Yahei", sans-serif'
      c.fillText(name.split('').join(' '), 256, street ? 90 : 102, 448)
      if (street) {
        c.fillRect(11, 159, 490, 70)
        c.fillStyle = '#234876'
        c.font = 'bold 33px Arial'
        for (const [x, side] of [
          [49, -1],
          [463, 1],
        ]) {
          c.beginPath()
          c.moveTo(x + 14 * side, 195)
          c.lineTo(x - 12 * side, 182)
          c.lineTo(x - 12 * side, 208)
          c.fill()
        }
      } else c.fillStyle = '#f9deaa'
      c.font = 'bold ' + (street ? 36 : 28) + 'px Arial'
      c.fillText(english[i], 256, street ? 198 : 190, street ? 359 : 410)
      c.restore()
    })
  })
}
export function signUV(index) {
  const x = (index % 2) * 0.5,
    y = 0.75 - Math.floor(index / 2) * 0.25
  return [
    [x, y],
    [x + 0.5, y],
    [x + 0.5, y + 0.25],
    [x, y + 0.25],
  ]
}

function waves() {
  const r = randomSeed(25689)
  const size = 256
  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < data.length; i++) data[i] = clamp(r()) * 255
  const t = new THREE.DataTexture(data, size, size)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.generateMipmaps = true
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.needsUpdate = true
  return t
}

export async function loadTextures() {
  const maps = {
    wall: 'large_sandstone_blocks_01',
    wallNormal: 'large_sandstone_blocks_01_n',
    mosaic: 'rock_wall_06',
    brick: 'castle_brick_07',
    tile: 'clay_roof_tiles_02',
    bark: 'bark_brown_02',
    grass: 'grass_ground',
    sand: 'coast_sand_01',
    reef: 'coast_rocks_03_diff',
    reefNormal: 'coast_rocks_03_nor_gl',
    ledge: 'coast_land_rocks_02_diff',
    ledgeNormal: 'coast_land_rocks_02_nor_gl',
    rock: 'seaside_rock',
    path: 'stone_pavers',
    pathNormal: 'stone_pavers_n',
    sky: 'sky',
  }
  const resources = document.getElementById('maps-inline')
  const offline = resources ? JSON.parse(resources.textContent) : null
  const path = (file) => offline?.[file] ?? import.meta.env.BASE_URL + 'maps/' + file
  const streetFont = document.fonts.load('600 81px Street', signs.join(''))
  const loader = new THREE.TextureLoader()
  const photos = Object.entries(maps).map(async ([name, file]) => {
    const texture = await loader.loadAsync(path(file + '.webp'))
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.anisotropy = name === 'path' ? 8 : 2
    return [name, texture]
  })
  // A vertex count followed by float XYZ, float UV, then uint16 indices.
  for (const [key, name] of [
    ['reef', 'coast_rocks_03'],
    ['ledge', 'coast_land_rocks_02'],
    ['reefSmall', 'coast_rocks_03_small'],
    ['ledgeSmall', 'coast_land_rocks_02_small'],
  ]) {
    photos.push(
      (async () => {
        const res = await fetch(path(name + '.bin'))
        if (!res.ok) throw new Error('Missing coastal mesh ' + name)
        const buffer = await res.arrayBuffer()
        const n = new Uint32Array(buffer, 0, 1)[0]
        const geometry = new THREE.BufferGeometry()
        geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buffer, 4, n * 3), 3))
        geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buffer, 4 + n * 12, n * 2), 2))
        geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(buffer, 4 + n * 20), 1))
        geometry.computeVertexNormals()
        return [key + 'Mesh', geometry]
      })(),
    )
  }
  const generated = {
    leaf: bough(),
    ginkgo: bough(false, true),
    needles: bough(true),
    litter: fallenLeaves(),
    tuft: blades(),
    flower: wildflowers(),
    noise: waves(),
  }
  generated.grove = distantTree(generated.leaf)
  await streetFont
  generated.sign = signAtlas()
  return { ...generated, ...Object.fromEntries(await Promise.all(photos)) }
}
