<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { usePreferencesStore } from '../stores/preferences'

defineProps<{ dimmed?: boolean }>()
const preferences = usePreferencesStore()
const layer = ref<HTMLElement>()
const suits = ['♠', '♥', '♣', '♦']
const ranks = ['A', 'K', 'Q', 'J', '10', '9', '7', '5']

// Jitter a grid instead of placing cards completely independently, so each
// visit has a new composition without bunching the whole deck in one corner.
const cards = Array.from({ length: 15 }, (_, index) => {
  const column = index % 5
  const row = Math.floor(index / 5)
  const depth = .25 + Math.random() * .75
  const suit = suits[Math.floor(Math.random() * suits.length)]
  return {
    id: index,
    suit,
    rank: ranks[Math.floor(Math.random() * ranks.length)],
    red: suit === '♥' || suit === '♦',
    x: (column + .16 + Math.random() * .68) * 20,
    y: (row + .12 + Math.random() * .76) * (100 / 3),
    depth,
    width: 65 + depth * 70,
    blur: 1.4 + (1 - depth) * 2.6,
    opacity: .09 + depth * .13,
    rotation: -28 + Math.random() * 56,
    drift: 14 + Math.random() * 22,
    sway: -18 + Math.random() * 36,
    duration: 9 + Math.random() * 10,
    delay: -Math.random() * 18,
  }
})

let frame = 0
let targetX = 0
let targetY = 0
let reducedMotion: MediaQueryList | undefined

function renderOffset() {
  frame = 0
  layer.value?.style.setProperty('--pointer-x', targetX + 'px')
  layer.value?.style.setProperty('--pointer-y', targetY + 'px')
}

function queueOffset(x: number, y: number) {
  targetX = x
  targetY = y
  if (!frame) frame = requestAnimationFrame(renderOffset)
}

function move(event: PointerEvent) {
  if (!preferences.animations || reducedMotion?.matches || event.pointerType === 'touch') return
  queueOffset((event.clientX / window.innerWidth - .5) * 36, (event.clientY / window.innerHeight - .5) * 28)
}

function resetOffset() { queueOffset(0, 0) }

onMounted(() => {
  reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  window.addEventListener('pointermove', move, { passive: true })
  document.documentElement.addEventListener('pointerleave', resetOffset)
  window.addEventListener('blur', resetOffset)
})

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', move)
  document.documentElement.removeEventListener('pointerleave', resetOffset)
  window.removeEventListener('blur', resetOffset)
  if (frame) cancelAnimationFrame(frame)
})
</script>

<template>
  <div ref="layer" class="floating-card-background" :class="{ dimmed }" aria-hidden="true">
    <div
      v-for="card in cards"
      :key="card.id"
      class="background-card-position"
      :style="{
        left: card.x + '%',
        top: card.y + '%',
        '--depth': card.depth,
        '--card-width': card.width + 'px',
        '--card-blur': card.blur + 'px',
        '--card-opacity': card.opacity,
        '--rotation': card.rotation + 'deg',
        '--drift': card.drift + 'px',
        '--sway': card.sway + 'px',
        '--duration': card.duration + 's',
        '--delay': card.delay + 's',
      }"
    >
      <div class="background-card-face" :class="{ red: card.red }">
        <span class="background-card-corner">{{ card.rank }}<small>{{ card.suit }}</small></span>
        <span class="background-card-suit">{{ card.suit }}</span>
        <span class="background-card-corner bottom">{{ card.rank }}<small>{{ card.suit }}</small></span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.floating-card-background {
  --pointer-x: 0px;
  --pointer-y: 0px;
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
  transition: opacity .5s ease;
}
.floating-card-background.dimmed { opacity: .56; }

.background-card-position {
  position: absolute;
  width: min(var(--card-width), 18vw);
  aspect-ratio: 5 / 7;
  transform: translate(-50%, -50%) translate(
    calc(var(--pointer-x) * var(--depth)),
    calc(var(--pointer-y) * var(--depth))
  );
  transition: transform .75s cubic-bezier(.2, .75, .25, 1);
  opacity: var(--card-opacity);
  filter: blur(var(--card-blur));
}
.background-card-face {
  box-sizing: border-box;
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 8%;
  background: #f8f5ef;
  color: #27213b;
  border: 2px solid #fff9;
  box-shadow: 0 10px 18px #150e2b77;
  font-family: 'Lato-Bold', sans-serif;
  transform: rotate(var(--rotation));
  animation: float-background-card var(--duration) ease-in-out var(--delay) infinite;
}
.background-card-face.red { color: #a52838; }
.background-card-corner {
  position: absolute;
  top: 7%;
  left: 9%;
  font-size: clamp(10px, 1.5vw, 19px);
  line-height: .95;
  text-align: center;
}
.background-card-corner small { display: block; font-size: .78em; margin-top: 2px; }
.background-card-corner.bottom {
  top: auto;
  left: auto;
  right: 9%;
  bottom: 7%;
  transform: rotate(180deg);
}
.background-card-suit {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: clamp(20px, 4vw, 52px);
}
@keyframes float-background-card {
  0%, 100% { transform: translate(0, 0) rotate(var(--rotation)); }
  50% { transform: translate(var(--sway), calc(-1 * var(--drift))) rotate(calc(var(--rotation) + 6deg)); }
}
:global(:root[data-animations="false"]) .background-card-position {
  transform: translate(-50%, -50%);
}
:global(:root[data-animations="false"]) .background-card-face { animation: none; }
@media (prefers-reduced-motion: reduce) {
  .background-card-position { transform: translate(-50%, -50%); transition: none; }
  .background-card-face { animation: none; }
}
@media (max-width: 560px) {
  .background-card-position:nth-child(3n) { display: none; }
  .background-card-position { width: min(var(--card-width), 23vw); }
}
</style>
