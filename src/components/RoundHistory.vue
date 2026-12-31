<script setup lang="ts">
import { useGameStore } from '../stores/game'
const game = useGameStore()
const fmt = (n: number) => n.toLocaleString('en-US',{maximumFractionDigits:2})
</script>
<template>
  <div v-if="!game.history.length" class="empty-history">Your completed rounds will appear here.</div>
  <div v-else class="history-list">
    <article v-for="round in game.history" :key="round.id" class="history-entry">
      <div class="history-heading"><strong>Round {{ round.round }} · {{ round.dealer }}</strong><strong :class="round.net > 0 ? 'positive' : round.net < 0 ? 'negative' : ''">{{ round.net > 0 ? '+' : round.net < 0 ? '−' : '' }}${{ fmt(Math.abs(round.net)) }}</strong></div>
      <p>Dealer {{ round.dealerTotal }} · {{ round.hands.map(h=> h.total + ' (' + h.result + ')').join(' / ') }}</p>
      <small>Bet {{ fmt(round.hands.reduce((n,h)=>n+h.wager,0)) }} chips</small>
    </article>
  </div>
</template>
