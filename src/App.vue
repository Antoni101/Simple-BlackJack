<script setup lang="ts">
import { onMounted, watchEffect } from 'vue'
import { useGameStore } from './stores/game'
import BlackjackTable from './components/BlackjackTable.vue'
import EventOffer from './components/EventOffer.vue'
import BrandLogo from './components/BrandLogo.vue'
import FloatingCards from './components/FloatingCards.vue'
import HomeMenu from './components/HomeMenu.vue'
import BettingPanel from './components/BettingPanel.vue'
import { usePreferencesStore } from './stores/preferences'
import { playSound } from './sound'

const game = useGameStore()
const preferences = usePreferencesStore()

watchEffect(() => {
  document.documentElement.dataset.theme = preferences.theme
  document.documentElement.dataset.animations = String(preferences.animations)
})

function tap(event: MouseEvent) {
  if (!(event.target instanceof Element)) return
  const button = event.target.closest('button:not(:disabled)')
  if (button) {
    playSound(button.getAttribute('data-sfx') === 'chip' ? 'chip' : 'button', preferences.volume)
  } else if (event.target.closest('[data-sfx="card-touch"]')) {
    playSound('card-touch', preferences.volume)
  }
}

onMounted(() => {
  requestAnimationFrame(() => { game.started = true })
})
</script>

<template>
  <FloatingCards :dimmed="game.gameVisible" />
  <main class="game-interface" @click.capture="tap">
    <BrandLogo />
    <button v-if="game.phase !== 'menu'" class="return-menu" @click="game.returnToMenu">Menu</button>
    <HomeMenu />
    <BettingPanel />

    <section v-if="game.roundChoicesVisible" class="round-selection">
      <span class="table-stage">Stage {{ game.nextDealer.stage }} · Round {{ game.runRounds + 1 }}</span>
      <h2>{{ game.nextDealer.boss ? 'Boss encounter' : 'Next round' }}</h2>
      <p v-if="game.nextDealer.boss">{{ game.nextDealer.name }} · {{ game.nextDealer.rule }} · win ${{ game.nextDealer.bounty }} bonus</p>
      <p>{{ game.chips.toLocaleString('en-US', { maximumFractionDigits: 2 }) }} chips · Minimum bet {{ game.minBet }}</p>
      <EventOffer />
      <p v-if="game.messageVisible && game.message.includes('Extra life')" class="positive">{{ game.message }}</p>
      <button class="primary-action" :disabled="!!game.offer || game.bankroll <= 0" @click="game.repeatBet">Repeat bet</button>
      <button class="secondary-action" :disabled="!!game.offer" @click="game.makeBets">Change bet</button>
    </section>

    <BlackjackTable />
    <p v-if="game.messageVisible && !game.gameVisible && !game.roundChoicesVisible && !game.betsVisible" class="game-toast" role="status">{{ game.message }}</p>
  </main>
</template>
