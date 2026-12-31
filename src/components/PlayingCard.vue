<script setup lang="ts">
import { computed } from 'vue'
import type { Card } from '../game'
import { usePreferencesStore } from '../stores/preferences'
const props = defineProps<{ card: Card; revealed: boolean }>()
const preferences = usePreferencesStore()
const hidden = computed(() => props.card.facedown && !props.revealed)
</script>

<template>
  <div class="table-playing-card" data-sfx="card-touch" :class="{ red: card.color === 'red', 'card-hidden': hidden, 'card-flipped': card.facedown && revealed }" :data-back="preferences.cardBack" :aria-label="hidden ? 'Face-down card' : card.rank + ' of ' + card.suit">
    <template v-if="hidden">
      <div class="card-back-pattern"><span>ab<span class="card-back-dot">.</span></span></div>
    </template>
    <template v-else>
      <div class="printed-corner">{{ card.rank }}<small>{{ card.symbol }}</small></div>
      <div class="printed-suit">{{ card.symbol }}</div>
      <div class="printed-corner inverted">{{ card.rank }}<small>{{ card.symbol }}</small></div>
    </template>
  </div>
</template>
