// Short procedural sound effects, built with Web Audio instead of audio downloads.
export type SoundEffect = 'button' | 'chip' | 'card-touch' | 'card-deal' | 'card-flip'
let context: AudioContext | undefined

// Each effect has a different texture. A small variation in playback rate
// keeps repeated clicks and dealing sounds from feeling identical.
const buffers = new Map<SoundEffect, AudioBuffer>()

function makeEffect(ctx: AudioContext, effect: SoundEffect): AudioBuffer {
  const duration = { button: .065, chip: .18, 'card-touch': .09, 'card-deal': .25, 'card-flip': .19 }[effect]
  const sampleRate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.ceil(sampleRate * duration), sampleRate)
  const samples = buffer.getChannelData(0)
  let low = 0
  let previous = 0
  let seed = 132721
  for (let i = 0; i < samples.length; i++) {
    const t = i / sampleRate
    // Independent noise source: never consume the randomness used to shuffle cards.
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const noise = seed / 0xffffffff * 2 - 1
    low += .12 * (noise - low)
    const crisp = noise - low
    const rustle = crisp * .6 + (noise - previous) * .15
    previous = noise
    if (effect === 'button') {
      samples[i] = (.45 * low + .2 * crisp) * Math.exp(-t * 75) +
        .13 * Math.sin(2 * Math.PI * 420 * t) * Math.exp(-t * 100)
    } else if (effect === 'chip') {
      // Two close, hard plastic clacks and short resonant tails.
      const clink = (offset: number, pitch: number) => {
        const d = t - offset
        if (d < 0) return 0
        return .22 * crisp * Math.exp(-d * 95) +
          (.18 * Math.sin(2 * Math.PI * pitch * d) + .09 * Math.sin(2 * Math.PI * pitch * 1.71 * d)) * Math.exp(-d * 34)
      }
      samples[i] = clink(0, 1850) + .6 * clink(.045, 2350)
    } else if (effect === 'card-touch') {
      samples[i] = (.22 * crisp + .32 * low) * Math.exp(-t * 46) +
        .06 * Math.sin(2 * Math.PI * 260 * t) * Math.exp(-t * 45)
    } else if (effect === 'card-deal') {
      // Sliding paper rising gently into a soft table impact.
      const slide = Math.sin(Math.PI * Math.min(1, t / .17)) ** 1.5
      const landing = t >= .15 ? Math.exp(-(t - .15) * 55) : 0
      samples[i] = .22 * rustle * slide + (.34 * low + .13 * crisp) * landing
    } else {
      // Short double paper flutter for the face-down card reveal.
      const first = Math.exp(-(((t - .04) / .025) ** 2))
      const second = Math.exp(-(((t - .12) / .035) ** 2))
      samples[i] = .23 * rustle * (first + second * .8) + .15 * low * second
    }
    // Smooth the very beginning and end to avoid unintended clicks.
    const edge = Math.min(1, t / .002, (duration - t) / .008)
    samples[i] *= Math.max(0, edge)
  }
  return buffer
}

export function playSound(effect: SoundEffect, volume: number) {
  if (volume <= 0 || typeof AudioContext === 'undefined') return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume().catch(() => {})
    let buffer = buffers.get(effect)
    if (!buffer) {
      buffer = makeEffect(context, effect)
      buffers.set(effect, buffer)
    }

    const source = context.createBufferSource()
    const gain = context.createGain()
    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = effect === 'button' ? 2200 : effect === 'chip' ? 4300 : 3000
    gain.gain.value = Math.min(100, volume) / 100 * .48
    source.buffer = buffer
    source.playbackRate.value = .96 + (performance.now() % 80) / 1000
    source.connect(filter).connect(gain).connect(context.destination)
    source.start()
  } catch {
    // Audio may be unavailable or blocked before user interaction.
  }
}
