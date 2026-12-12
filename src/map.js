import { places, edge, beach, onPier, pier } from './plan.js'
import { randomSeed } from './geometry.js'

const number = (i) => String(i + 1).padStart(2, '0')

// Map coordinates are derived from the same curve as the seawall. North is up.
export function routeMap(pose, current) {
  const rand = randomSeed(81192)
  // Keep the entire walk in frame while allowing visitors to fly out to sea.
  const north = Math.min(-98, pose.x - 10)
  const height = Math.max(160, pose.x + 12 - north),
    width = (height * 180) / 160
  const left = -29 - width / 2,
    right = left + width
  const locate = (x, y) => `left:${((x - left) * 100) / width}%;top:${((y - north) * 100) / height}%`
  const view = [left, north, width, height].join(' ')
  const rect = `x="${left}" y="${north}" width="${width}" height="${height}"`
  let trees = '',
    buildings = '',
    points = '',
    sand = ''
  for (let z = Math.ceil(-left) + 2; z >= -right - 2; z -= 2) {
    points += -z + ',' + edge(z).toFixed(2) + ' '
    sand += -z + ',' + (edge(z) + beach(z) * 18 + 1.6).toFixed(2) + ' '
  }
  for (let i = 0; i < 470; i++) {
    const x = rand(-128, 65),
      y = rand(-109, -4)
    if (y > edge(-x) - 7 || Math.abs(x + 44) < 5 || Math.abs(y + 38) < 6) continue
    trees +=
      '<circle cx="' +
      x.toFixed(1) +
      '" cy="' +
      y.toFixed(1) +
      '" r="' +
      rand(1.1, 3.8).toFixed(1) +
      '" fill="' +
      (i % 3 ? '#98ac7d' : '#677e65') +
      '"/>'
  }
  for (const [x, y, a] of [
    [7, -15, -42],
    [-13, -58, -10],
    [-27, -18, -68],
    [29, -14, -65],
    [-65, -19, 0],
    [-86, -24, 0],
    [-65, -58, -10],
    [-66, -86, 4],
    [-21, -83, 3],
    [17, -54, 0],
  ]) {
    buildings += `<path d="M-5-7H6V4H3V7H-5Z" fill="#cca887" stroke="#f8edd3" stroke-width=".92" transform="translate(${x} ${y}) rotate(${a})"/>`
  }
  // Keep the decorative water strokes in the map's own coordinate system.
  // Some WebGL compositors clip the parent dialog around a tiled SVG pattern.
  let ripples = ''
  for (let y = -10; y < north + height; y += 8)
    for (let x = left + 1; x < right; x += 13.7) {
      ripples += `M${x.toFixed(1)} ${y}q2 1.25 4 0t4 0`
    }
  const [tipX, tipZ] = onPier(pier.length, 0)
  const route = places
    .map((p, i) => {
      const x = -p.focus[1],
        y = p.focus[0]
      return `<button class="map-pin" data-go="${i}" style="${locate(x, y)}" aria-label="前往${p.title}" aria-current="${i === current}">${number(i)}</button>`
    })
    .join('')
  return `<div class="map-art">
    <svg viewBox="${view}" aria-hidden="true">
      <rect ${rect} fill="#8fbfc1"/>
      <path d="${ripples}" fill="none" stroke="#fff" stroke-width=".49" opacity=".29"/>
      <polygon points="${left - 2},-116 ${sand} ${right + 2},-116" fill="#f3e2be"/>
      <polygon points="${left - 2},-116 ${points} ${right + 2},-116" fill="#c6d0ac"/>
      <g opacity=".43">${trees}</g>
      <g fill="none" stroke="#fbf4df">
        <path d="M-44-13V-114M-117-38H65" stroke-width="5.6"/>
        <path d="M-68-99V-8M-10-99V-8M30-99V-8M-120-75H62" stroke-width="1.7" opacity=".78"/>
        <polyline points="${points}" stroke-width="4" transform="translate(0 -3)"/>
      </g>
      <path d="M${-pier.z} ${pier.x} L${-tipZ} ${tipX}" stroke="#e6d5bd" stroke-width="2.64" />
      <path d="M${-tipZ} ${tipX} q-24 0 -53 -15" fill="none" stroke="#698987" stroke-width=".92" stroke-dasharray=".9 1.8"/>
      <path d="M-73 -2 h8 v5 h-8Z" fill="#efe9d2"/>
      ${buildings}
      <text x="-46" y="27" text-anchor="middle" fill="#416f74" letter-spacing="2.1" font-size="5">太平灣</text>
      <g transform="translate(49 -83)" fill="#325351" text-anchor="middle">
        <text y="-4" font-size="4.7" font-weight="700">N</text>
        <path d="m0-2 2.6 9L0 5l-2.6 2Z"/>
      </g>
    </svg>
    ${route}
    <span class="you" role="img" aria-label="目前位置" style="${locate(-pose.z, pose.x)};--heading:${pose.yaw + Math.PI / 2}rad"></span>
  </div>`
}
export function placesPanel(pose, current) {
  return `<h2 id="dialog-title">導覽地圖</h2>
    <div class="map-grid">
      <div>${routeMap(pose, current)}
        <div class="map-caption"><span><i></i>目前位置</span>漫遊示意圖</div>
      </div>
      <div class="destinations">
        ${places
          .map(
            (place, i) => `<button class="destination" data-go="${i}" aria-current="${i === current}">
          <span>${number(i)}</span>
          <strong>${place.title}</strong>
          <small>${place.hint}</small>
        </button>`,
          )
          .join('')}
      </div>
    </div>`
}
