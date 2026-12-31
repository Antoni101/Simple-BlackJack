<script setup lang="ts">
import { onMounted, watchEffect } from 'vue'
import { useGameStore } from './stores/game'
import PlayingCard from './components/PlayingCard.vue'
import BrandLogo from './components/BrandLogo.vue'
import HomeMenu from './components/HomeMenu.vue'
import BettingPanel from './components/BettingPanel.vue'
import { usePreferencesStore } from './stores/preferences'
import { playTap } from './sound'

const game = useGameStore()
const preferences = usePreferencesStore()

watchEffect(() => {
  document.documentElement.dataset.theme = preferences.theme
  document.documentElement.dataset.animations = String(preferences.animations)
})

function tap(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('button:not(:disabled)')) {
    playTap(preferences.volume)
  }
}

onMounted(() => {
  requestAnimationFrame(() => { game.started = true })
})
</script>

<template>
  <main @click="tap">
    <BrandLogo />
    <button v-if="game.phase !== 'menu'" class="return-menu" @click="game.returnToMenu">Menu</button>
    <HomeMenu />
    <BettingPanel />

    <section v-if="game.roundChoicesVisible" class="round-selection">
      <h2>Next round</h2>
      <p>{{ game.chips.toLocaleString('en-US', { maximumFractionDigits: 2 }) }} chips in play</p>
      <button class="primary-action" @click="game.newRound">Play again with same bet</button>
      <button class="secondary-action" @click="game.makeBets">Change bet</button>
    </section>

  <p id="txt" class="text-center" :style="{ transform: game.messageVisible ? 'scale(1)' : 'scale(0)', opacity: game.messageVisible ? 1 : 0 }">{{ game.message }}</p>

  <div id="game" class="items-center justify-center" :style="{ display: game.gameVisible ? 'flex' : 'none', opacity: game.gameExpanded ? 1 : 0, transition: game.gameTransition }">
    <p id="A" class="values">{{ game.playerValue }}</p>
    <p id="B" class="values" :style="{ display: game.dealerRevealed ? 'block' : 'none' }">{{ game.dealerValue }}</p>

    <div id="dealerHand" class="hand fixed flex">
      <PlayingCard v-for="card in game.dealerHand" :key="card.id" :card="card" :revealed="game.dealerRevealed" @toggle="game.toggleAce" />
    </div>
    <div id="playerHand" class="hand fixed flex">
      <PlayingCard v-for="card in game.playerHand" :key="card.id" :card="card" :revealed="true" @toggle="game.toggleAce" />
    </div>

    <div id="options" :style="{ display: game.optionsVisible ? 'block' : 'none', opacity: game.optionsExpanded ? 1 : 0, transform: game.optionsExpanded ? 'scale(1)' : 'scale(0.5)' }">
      <button class="hit" @click="game.hit">Hit</button>{{ ' ' }}
      <button class="stand" @click="game.stand">Stand</button>
    </div>
  </div>

  </main>
</template>
