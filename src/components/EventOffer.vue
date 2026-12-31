<script setup lang="ts">
import { useGameStore } from '../stores/game'
const game=useGameStore()
</script>
<template>
  <aside v-if="game.event" class="event-offer">
    <span class="event-label">Random event</span>
    <strong>{{ game.event.title }}</strong>
    <p>{{ game.event.description }}</p>
    <div class="event-actions"><button class="primary-action" @click="game.chooseEvent(true)">Accept</button><button class="secondary-action" @click="game.chooseEvent(false)">Skip</button></div>
  </aside>
</template>
