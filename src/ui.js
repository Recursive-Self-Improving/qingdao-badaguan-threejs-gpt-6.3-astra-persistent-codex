import { compass, icon } from './icons.js'
import { placesPanel } from './map.js'
import { places, locationAt } from './plan.js'
import { presets } from './light.js'
import { ambience } from './audio.js'

const el = (id) => document.getElementById(id)
const on = (id, fn) => el(id).addEventListener('click', fn)
const timeIcons = ['sunrise', 'sun', 'sunset', 'moon']
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')

const help = `
  <h2 id="dialog-title">操作說明</h2>
  <div class="help-list">
    <p><span>前後左右移動</span><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span></p>
    <p><span>加速</span><span>按住 <kbd>Shift</kbd></span></p>
    <p><span>降低 ／ 升高</span><span>中鍵拖曳或 <kbd>Q</kbd><kbd>E</kbd></span></p>
    <p><span>環視</span><span>滑鼠拖曳或方向鍵</span></p>
    <p><span>步行</span><span>點擊地面或滾動滾輪</span></p>
    <p><span>平移</span><span>按住滑鼠右鍵拖曳</span></p>
    <p><span>導覽地圖 ／ 切換景點</span><span><kbd>M</kbd><kbd>1</kbd> – <kbd>4</kbd></span></p>
    <p><span>拍照 ／ 隱藏介面</span><span><kbd>P</kbd><kbd>H</kbd></span></p>
    <p><span>重回觀景點 ／ 說明</span><span><kbd>R</kbd><kbd>?</kbd></span></p>
  </div>
  <p class="touch-tip">觸控時，拖曳左側移動，拖曳右側環視。雙指在右側上下滑動可調整高度。輕點地面就能走過去。</p>`

export function interfaceFor(player, world, snapshot) {
  const panel = el('panel'),
    content = el('panel-content')
  const times = el('times'),
    time = el('time'),
    sound = ambience()
  let current = 0,
    currentTime = 1,
    toastTimer,
    transitionTimer,
    photoURL
  let lastHeading = NaN
  for (const node of document.querySelectorAll('[data-icon]')) node.innerHTML = icon(node.dataset.icon)
  el('compass').innerHTML = compass()
  const dial = el('compass').querySelector('.dial')
  const label = (id, name) => {
    const b = el(id)
    b.dataset.tip = name
    b.setAttribute('aria-label', name)
  }
  function showToast(message) {
    clearTimeout(toastTimer)
    el('toast').textContent = message
    el('toast').classList.add('active')
    toastTimer = setTimeout(() => el('toast').classList.remove('active'), 2050)
  }
  function setPlace(index) {
    current = index
    el('num').textContent = String(index + 1).padStart(2, '0')
    el('place-name').textContent = places[index].title
    el('place').setAttribute('aria-label', places[index].title + '，查看景點資訊')
  }
  function moved(p) {
    if (lastHeading !== p.yaw) {
      dial.style.transform = 'rotate(' + (-p.yaw - Math.PI / 2) + 'rad)'
      lastHeading = p.yaw
    }
    const index = locationAt(p.x, p.z)
    if (current !== index && !pending.has('travel')) setPlace(index)
    sound.locate(p)
  }
  // One fade may contain both a time and a location change. Keep the last
  // request of each kind and apply the light before composing the new view.
  const pending = new Map()
  function applyChanges() {
    if (!pending.size) return
    clearTimeout(transitionTimer)
    const time = pending.get('time'),
      travel = pending.get('travel')
    pending.clear()
    time?.()
    travel?.()
    requestAnimationFrame(() => {
      if (!pending.size) el('fade').classList.remove('active')
    })
  }
  function cut(kind, fn) {
    pending.set(kind, fn)
    if (reduceMotion.matches) {
      applyChanges()
      return
    }
    if (pending.size === 1) {
      clearTimeout(transitionTimer)
      el('fade').classList.add('active')
      transitionTimer = setTimeout(applyChanges, 190)
    }
  }
  function travel(index) {
    index = (index + places.length) % places.length
    if (panel.open) panel.close()
    closeTime()
    setPlace(index)
    cut('travel', () => player.go(places[index]))
  }
  function openPanel(kind, html) {
    closeTime()
    applyChanges()
    panel.className = kind
    content.innerHTML = html
    player.setBlocked(true)
    panel.showModal()
  }
  panel.querySelector('.close').onclick = () => panel.close()
  panel.addEventListener('close', () => {
    if (panel.open) return
    player.setBlocked(false)
    if (photoURL) {
      URL.revokeObjectURL(photoURL)
      photoURL = null
    }
    content.replaceChildren()
  })
  panel.addEventListener('click', (e) => {
    if (e.target === panel) {
      const r = panel.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        panel.close()
    }
    const button = e.target.closest('[data-go]')
    if (button) travel(Number(button.dataset.go))
  })
  const map = () => {
    applyChanges()
    openPanel('map-panel', placesPanel(player.pose, current))
  }
  on('place', map)
  on('map', map)
  on('prev', () => travel(current - 1))
  on('next', () => travel(current + 1))
  on('instructions', () => openPanel('help-panel', help))
  on('compass', () => player.faceNorth())
  function closeTime() {
    times.hidden = true
    time.setAttribute('aria-expanded', 'false')
  }
  times.innerHTML = presets
    .map(
      (m, i) => `<button data-index="${i}" aria-pressed="${i === currentTime}">
    ${icon(timeIcons[i])}<span>${m.title}</span><small>${m.time}</small></button>`,
    )
    .join('')
  on('time', () => {
    if (!times.hidden) closeTime()
    else {
      times.hidden = false
      time.setAttribute('aria-expanded', 'true')
    }
  })
  on('times', (e) => {
    const button = e.target.closest('[data-index]')
    if (!button) return
    const index = Number(button.dataset.index)
    closeTime()
    if (index === currentTime) return
    currentTime = index
    for (const node of times.children) node.setAttribute('aria-pressed', String(node === button))
    time.querySelector('.time-name').textContent = presets[index].title
    time.querySelector('.time-symbol').innerHTML = icon(timeIcons[index])
    time.setAttribute('aria-label', presets[index].title + '，切換時段')
    cut('time', () => world.setTime(index))
  })
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.chooser')) closeTime()
  })
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest('.chooser')) closeTime()
  })
  on('sound', async () => {
    try {
      const active = await sound.toggle(player.pose)
      el('sound').innerHTML = '<span data-icon>' + icon(active ? 'sound' : 'muted') + '</span>'
      el('sound').setAttribute('aria-pressed', active)
      label('sound', active ? '關閉環境音' : '開啟環境音')
      showToast(active ? '已開啟環境音' : '已關閉環境音')
    } catch {
      showToast('無法播放環境音')
    }
  })
  function clean(value) {
    el('experience').classList.toggle('clean', value)
    el('exit-clean').hidden = !value
    closeTime()
  }
  on('exit-clean', () => clean(false))
  function fullIcon() {
    el('full').innerHTML =
      '<span data-icon>' + icon(document.fullscreenElement ? 'collapse' : 'expand') + '</span>'
    label('full', document.fullscreenElement ? '離開全螢幕' : '全螢幕')
  }
  if (!document.fullscreenEnabled) {
    label('full', '隱藏介面')
    el('full').innerHTML = '<span data-icon>' + icon('eye') + '</span>'
  }
  on('full', async () => {
    if (!document.fullscreenEnabled) {
      clean(true)
      return
    }
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      showToast('全螢幕模式無法使用')
    }
  })
  document.addEventListener('fullscreenchange', fullIcon)
  async function capture() {
    applyChanges()
    const place = places[current]
    const period = presets[currentTime]
    const blob = await snapshot()
    if (!blob) {
      showToast('無法取得照片')
      return
    }
    if (panel.open) return
    photoURL = URL.createObjectURL(blob)
    openPanel(
      'photo-panel',
      `<h2 id="dialog-title">${place.title}</h2>
      <img src="${photoURL}" alt="青島八大關 · ${place.title}${period.title}風景">
      <div class="photo-row">
        <span>青島八大關&emsp;·&emsp;${period.title}</span>
        <a class="save" download="青島八大關-${place.title}-${period.title}.png" href="${photoURL}">${icon('download')}儲存照片</a>
      </div>`,
    )
  }
  on('photo', capture)
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey || e.repeat) return
    if (panel.open) {
      if (e.code === 'KeyM' && panel.classList.contains('map-panel')) panel.close()
      return
    }
    if (e.key === 'Escape') {
      closeTime()
      clean(false)
    }
    if (e.code === 'KeyM') map()
    if (e.code === 'KeyH') clean(el('exit-clean').hidden)
    if (e.code === 'KeyP') capture()
    if (e.code === 'KeyR') travel(current)
    if (e.key === '?' || e.code === 'Slash') openPanel('help-panel', help)
    if (/^[1-4]$/.test(e.key)) travel(Number(e.key) - 1)
  })
  setPlace(0)
  return { moved, travel }
}
