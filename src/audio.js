import { edge } from './plan.js'
import { clamp } from './geometry.js'

// Layers of filtered surf and foliage drift out of phase. All sound starts
// inside a user gesture and the audio clock stops when the page is hidden.
export function ambience() {
  let context,
    bus,
    sea,
    leaves,
    active = false,
    timer
  function noise(buffer, filter, frequency, amplitude, period, parent, pan) {
    const source = context.createBufferSource(),
      tone = context.createBiquadFilter()
    source.buffer = buffer
    source.loop = true
    source.playbackRate.value = 0.83 + Math.random() * 0.46
    tone.type = filter
    tone.frequency.value = frequency
    tone.Q.value = 0.56
    const gain = context.createGain()
    gain.gain.value = amplitude
    const wave = context.createOscillator(),
      amount = context.createGain()
    wave.frequency.value = 1 / period
    amount.gain.value = amplitude * 0.67
    wave.connect(amount).connect(gain.gain)
    const panner = context.createStereoPanner()
    panner.pan.value = pan
    source.connect(tone).connect(gain).connect(panner).connect(parent)
    source.start()
    wave.start()
  }
  function birds() {
    if (!active) return
    const count = Math.floor(2 + Math.random() * 3)
    const f = 2110 + Math.random() * 1100
    const pan = context.createStereoPanner()
    pan.pan.value = Math.random() * 1.7 - 0.85
    pan.connect(leaves)
    for (let i = 0; i < count; i++) {
      const t = context.currentTime + i * 0.156
      const chirp = context.createOscillator(),
        volume = context.createGain()
      chirp.frequency.setValueAtTime(f * (0.74 + 0.17 * Math.random()), t)
      chirp.frequency.linearRampToValueAtTime(f * (1.15 - 0.02 * i), t + 0.063)
      chirp.frequency.exponentialRampToValueAtTime(f * 0.85, t + 0.117)
      volume.gain.setValueAtTime(0, t)
      volume.gain.linearRampToValueAtTime(0.013, t + 0.031)
      volume.gain.exponentialRampToValueAtTime(0.0001, t + 0.126)
      chirp.connect(volume).connect(pan)
      chirp.start(t)
      chirp.stop(t + 0.14)
    }
    timer = setTimeout(birds, 8300 + Math.random() * 12200)
  }
  function init() {
    context = new AudioContext()
    bus = context.createGain()
    bus.gain.value = 0
    sea = context.createGain()
    leaves = context.createGain()
    sea.connect(bus)
    leaves.connect(bus)
    bus.connect(context.destination)
    const buffer = context.createBuffer(1, context.sampleRate * 16, context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    noise(buffer, 'lowpass', 308, 0.49, 9.34, sea, 0.11)
    noise(buffer, 'bandpass', 642, 0.17, 7.6, sea, 0.32)
    noise(buffer, 'bandpass', 1653, 0.059, 7.24, sea, -0.42)
    noise(buffer, 'bandpass', 3930, 0.017, 5.75, sea, -0.14)
    noise(buffer, 'lowpass', 160, 0.34, 15.3, leaves, -0.23)
    noise(buffer, 'bandpass', 3160, 0.036, 10.42, leaves, 0.49)
    noise(buffer, 'bandpass', 1807, 0.033, 6.18, leaves, -0.64)
  }
  function locate(p) {
    if (!context || context.state === 'suspended') return
    const k = clamp(1 - (edge(p.z) - p.x) / 45)
    sea.gain.setTargetAtTime(0.12 + 0.88 * k, context.currentTime, 0.53)
    leaves.gain.setTargetAtTime(1 - 0.7 * k, context.currentTime, 0.76)
  }
  document.addEventListener('visibilitychange', () => {
    if (!context || !active) return
    clearTimeout(timer)
    if (document.hidden) context.suspend()
    else {
      context.resume()
      timer = setTimeout(birds, 3900)
    }
  })
  return {
    locate,
    async toggle(p) {
      if (!context) init()
      await context.resume()
      locate(p)
      active = !active
      bus.gain.setTargetAtTime(active ? 0.69 : 0, context.currentTime, 0.16)
      clearTimeout(timer)
      if (active) timer = setTimeout(birds, 3900)
      else timer = setTimeout(() => context.suspend(), 940)
      return active
    },
  }
}
