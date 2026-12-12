import { clamp, mix, smooth } from './geometry.js'

// Local coordinate system in metres. The coast runs east (negative Z) and
// curves inland around the headland. North is to the left when facing east.
const shoreline = [
  [-120, -76],
  [-90, -58],
  [-72, -36],
  [-54, -12],
  [-40, 0.2],
  [-27, 6.4],
  [-14, 7.9],
  [0, 5.5],
  [15, 3.2],
  [26, 3.7],
  [39, 3.5],
  [52, 2.2],
  [66, -1.7],
  [81, -3.3],
  [98, -0.6],
  [116, 6.5],
  [136, 8],
  [170, -4],
  [235, -35],
]
export function edge(z) {
  let index = 1
  while (index < shoreline.length - 1 && z > shoreline[index][0]) index++
  const a = shoreline[index - 1],
    b = shoreline[index]
  const t = clamp((z - a[0]) / (b[0] - a[0]))
  const slope = (i) => {
    const p = shoreline[Math.max(0, i - 1)],
      q = shoreline[Math.min(shoreline.length - 1, i + 1)]
    return (q[1] - p[1]) / (q[0] - p[0])
  }
  return (
    mix(a[1], b[1], t * t * (3 - 2 * t)) +
    t * (1 - t) * (b[0] - a[0]) * ((1 - t) * slope(index - 1) - t * slope(index))
  )
}
export const tangent = (z) => Math.atan((edge(z + 0.1) - edge(z - 0.1)) * 5)
export const beach = (z) => smooth(47, 68, z) * (1 - smooth(100, 132, z))
export const seaLevel = -2.85
// All rock scans, the jetty and their foam fit inside this padded footprint.
export const reefArea = { left: -80, near: -128, width: 256, depth: 288 }
export const tideLine = (z) => edge(z) + 2.35 + beach(z) * 17.2
export const pathWidth = 7.6

// A stone breakwater extends south from the eastern end of the sand.
export const pier = { x: 1.55, z: 58.15, a: -0.125, length: 53.4, half: 1.59 }
const pc = Math.cos(pier.a),
  ps = Math.sin(pier.a)
export const alongPier = (x, z) => [
  (x - pier.x) * pc - (z - pier.z) * ps,
  (x - pier.x) * ps + (z - pier.z) * pc,
]
export const onPier = (u, v) => [pier.x + u * pc + v * ps, pier.z - u * ps + v * pc]
export const pierTop = (u) => -1.67 - 0.0097 * u
export function pierHeight(x, z) {
  const [u, v] = alongPier(x, z)
  if (u < 0 || u > pier.length) return -Infinity
  const side = Math.abs(v) - pier.half
  if (side <= 0) return pierTop(u)
  if (side < 1.46 && u >= 1.2 && u <= 9.4) return pierTop(u) - side * 0.51
  return pierTop(u) - side * 1.93
}

export const villa = { x: -15.25, z: -6.8, a: 0.75 }
export const princess = { x: -59, z: 13, a: 0.18 }

export const places = [
  {
    title: '花石樓',
    en: 'HUASHI VILLA',
    x: 0.82,
    z: 29.62,
    height: 2.71,
    yaw: -0.121,
    pitch: 0.104,
    focus: [-10, 0],
    hint: '黃海路十八號的花崗岩別墅，圓塔朝向太平灣。',
  },
  {
    title: '居庸關路',
    en: 'JUYONGGUAN ROAD',
    x: -16.72,
    z: 44.07,
    height: 1.8,
    yaw: -1.58,
    pitch: 0.084,
    focus: [-35, 44],
    hint: '深秋的銀杏染黃了街道，沿著石牆能走到公主樓。',
  },
  {
    title: '公主樓',
    en: 'PRINCESS VILLA',
    x: -50.29,
    z: 36.71,
    height: 2.26,
    yaw: -0.385,
    pitch: 0.234,
    focus: [-59, 20],
    hint: '薄荷綠的牆面、白色窗框與陡峭山牆藏在松樹之間。',
  },
  {
    title: '第二海水浴場',
    en: 'NO. 2 BATHING BEACH',
    x: 12.9,
    z: 92.5,
    height: 2.23,
    yaw: 0.133,
    pitch: 0.033,
    focus: [8, 80],
    hint: '沿石堤回望紅瓦與樹梢，黃昏時可在水邊看夕陽。',
  },
]

export function viewpoint(index, aspect, period = 1) {
  const view = places[index]
  const portrait = 1 - smooth(0.5, 1.14, aspect)
  if (index === 0) return { ...view, yaw: view.yaw - 0.09 * portrait, pitch: view.pitch - 0.031 * portrait }
  if (index === 3 && period === 2) return { ...view, x: 12, z: 73, height: 2, yaw: 2.58, pitch: -0.012 }
  if (index === 1) return { ...view, x: view.x + 2.35 * portrait }
  return view
}

export function locationAt(x, z) {
  if (z > 53 && x > -18) return 3
  if (x < -40 && z < 40 && z > -16) return 2
  if (x < -9 && z > 25) return 1
  if (x < -36) return 2
  return 0
}

export function terrainY(x, z) {
  const d = x - edge(z)
  if (d < 0) return 0
  if (beach(z) < 0.08) return seaLevel + 0.13
  const top = mix(-2.44, -1.12, beach(z))
  const sand = mix(top, seaLevel - 0.12, d / (tideLine(z) - edge(z) + 1))
  let height = Math.max(seaLevel + 0.06, sand)
  const along = x - edge(69)
  if (z > 65 && z < 73 && along < 5.55) height = Math.max(height, -clamp(along * 0.286, 0, 1.56))
  return height
}
