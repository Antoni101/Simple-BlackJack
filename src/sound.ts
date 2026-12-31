// Short, synthesized UI tap (no music or external audio assets).
let context: AudioContext | undefined

export function playTap(volume: number) {
  if (volume <= 0) return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume().catch(() => {})
    const length = Math.floor(context.sampleRate * 0.045)
    const buffer = context.createBuffer(1, length, context.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 5)
    const source = context.createBufferSource()
    const gain = context.createGain()
    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 1600
    gain.gain.value = volume / 100 * 0.085
    source.buffer = buffer
    source.connect(filter).connect(gain).connect(context.destination)
    source.start()
  } catch {
    // Audio is optional and may not be available in every browser.
  }
}
