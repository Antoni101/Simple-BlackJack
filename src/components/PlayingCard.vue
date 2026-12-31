<script setup lang="ts">
import type { Card } from '../game'

defineProps<{ card: Card; revealed: boolean }>()
const emit = defineEmits<{ toggle: [card: Card] }>()
</script>

<template>
  <div
    class="card relative block"
    :style="{
      color: card.facedown && !revealed ? 'white' : card.color,
      border: card.rank === 'A' && !card.facedown ? '4px solid Orange' : '3px solid ' + card.color,
      transition: card.facedown && revealed ? '1s' : undefined,
    }"
    @click="emit('toggle', card)"
  >
    <h4 class="topTxt cardTxt">{{ card.rank }}</h4>
    <p class="suitTxt cardTxt">{{ card.symbol }}</p>
    <h4 class="bottomTxt cardTxt">{{ card.rank }}</h4>
  </div>
</template>
