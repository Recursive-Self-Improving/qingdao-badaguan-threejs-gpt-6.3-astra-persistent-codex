const paths = {
  sun: '<circle cx="12" cy="12" r="4.25"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>',
  sunrise:
    '<path d="M3 18h18M7 21h10M6.5 15a5.5 5.5 0 0 1 11 0M12 1v6M9 4l3-3 3 3M5 8l1.5 1.5M19 8l-1.5 1.5M2 14h2M20 14h2"/>',
  sunset:
    '<path d="M3 18h18M7 21h10M6.5 15a5.5 5.5 0 0 1 11 0M12 1v6M9 4l3 3 3-3M5 8l1.5 1.5M19 8l-1.5 1.5M2 14h2M20 14h2"/>',
  moon: '<path d="M20.8 14a9.3 9.3 0 1 1-10.7-11 7.8 7.8 0 0 0 10.7 11Z"/><path d="M18 3v5M15.5 5.5h5"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3ZM16 8.5a5 5 0 0 1 0 7M18.8 5a9.3 9.3 0 0 1 0 14"/>',
  muted: '<path d="M2.5 9h4l5-4v14l-5-4h-4ZM16 9.5l5 5m0-5-5 5"/>',
  camera:
    '<path d="M3.7 6.8h3l1.7-2.5h7.2l1.7 2.5h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H3.7a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4.1"/>',
  expand: '<path d="M3.3 9V3.3H9m-5.7 12v5.4H9m6 0h5.7V15m0-6V3.3H15"/>',
  collapse: '<path d="M9 3v6H3m12-6v6h6M3 15h6v6m12-6h-6v6"/>',
  pin: '<path d="M20 10c0 5.6-8 12-8 12s-8-6.4-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  left: '<path d="m14.7 5-7 7 7 7"/>',
  right: '<path d="m9.3 5 7 7-7 7"/>',
  mouse: '<rect x="5" y="1" width="14" height="22" rx="7"/><path d="M12 5.6v4"/>',
  map: '<path d="m1.9 5.5 6.6-3 7 3 6.6-3v16l-6.6 3-7-3-6.6 3ZM8.5 2.5v16m7-13v16"/>',
  help: '<circle cx="12" cy="12" r="9.3"/><path d="M9.6 9a2.52 2.52 0 1 1 4.13 1.94C12.8 11.7 12 12 12 13.55M12 16.4v.24"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
  eye: '<path d="M2 12c6-11 14-11 20 0-6 11-14 11-20 0Z"/><circle cx="12" cy="12" r="3"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5"/>',
}
export function icon(name) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths[name] +
    '</svg>'
  )
}

export function compass() {
  let marks = ''
  for (let i = 0; i < 60; i++) {
    const primary = i % 5 === 0
    const h = i % 15 === 0 ? 8 : primary ? 6 : 2.6
    marks +=
      '<path stroke="currentColor" stroke-width="' +
      (primary ? 1.6 : 1) +
      '" d="M50 10v' +
      h +
      '" transform="rotate(' +
      i * 6 +
      ' 50 50)" opacity="' +
      (primary ? 1 : 0.7) +
      '"/>'
  }
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="43" fill="#192d31" fill-opacity="0.22" stroke="currentColor" stroke-opacity=".44"/>
    <g class="dial">
      ${marks}
      <text x="50" y="3" text-anchor="middle" fill="#fffdf3" font-family="Georgia,serif" font-size="15" font-weight="bold">N</text>
      <path d="M50 21 59 51 50 47 41 51Z" fill="#ff6855" stroke="#fff4d8" stroke-width=".75"/>
      <path d="M50 79 59 51 50 54 41 51Z" fill="#fff9e7"/>
      <circle cx="50" cy="50" r="3.6" fill="#fdf1c8" stroke="#614f40" stroke-width=".9"/>
    </g>
    <path d="m46 4 4 5 4-5Z" fill="currentColor"/>
  </svg>`
}
