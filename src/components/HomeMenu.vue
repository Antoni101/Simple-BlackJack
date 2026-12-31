<script setup lang="ts">
import { computed, ref } from 'vue'
import { useGameStore } from '../stores/game'
import { usePreferencesStore } from '../stores/preferences'
import GameDialog from './GameDialog.vue'

const game = useGameStore()
const settings = usePreferencesStore()
const menuExpanded = ref(false)
const panel = ref<'help' | 'stats' | 'settings' | 'new' | null>(null)
const winRate = computed(() => game.statistics.rounds ? Math.round(game.statistics.wins / game.statistics.rounds * 100) : 0)
const themes = [
  { id: 'purple', label: 'Classic', color: '#663399' },
  { id: 'felt', label: 'Casino', color: '#174d3d' },
  { id: 'midnight', label: 'Midnight', color: '#222c44' },
] as const

function newGame() {
  if (game.savedRun) panel.value = 'new'
  else game.start()
}

const format = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 })
</script>

<template>
  <div id="menu" :style="{ display: game.menuVisible ? 'block' : 'none', opacity: game.menuFading ? 0 : 1, transition: '0.3s' }">
    <div class="home-menu-content" :class="{ 'home-menu-ready': game.started }">
      <h1 class="game-title">abBlackJack</h1>
      <div class="home-actions" :class="{ 'home-actions-expanded': menuExpanded }">
        <Transition name="play-reveal" mode="out-in">
          <button v-if="!menuExpanded" id="playBtn" key="play" @click="menuExpanded = true">Play</button>
          <div v-else key="options" class="home-actions-list">
            <button id="startBtn" @click="newGame">New Game</button>
            <button class="menu-option" :disabled="!game.savedRun" @click="game.resume">Continue Game</button>
            <button class="menu-option" @click="panel = 'help'">How to Play</button>
            <div class="home-actions-row">
              <button class="menu-option" @click="panel = 'stats'">Statistics</button>
              <button class="menu-option" @click="panel = 'settings'">Settings</button>
            </div>
          </div>
        </Transition>
      </div>
    </div>

    <GameDialog v-if="panel === 'help'" title="How to Play" @close="panel = null">
      <p class="dialog-intro">Get closer to 21 than the dealer without going over.</p>
      <ol class="help-steps">
        <li><strong>Place your bet.</strong><span>Use your virtual cash to buy chips, then deal the cards.</span></li>
        <li><strong>Play your hand.</strong><span>Number cards are face value, J, Q and K are 10, and Aces can be 1 or 11. Click an Ace to change its value.</span></li>
        <li><strong>Hit or stand.</strong><span>Hit draws another card. Stand lets the dealer draw until reaching at least 17. Going over 21 is a bust.</span></li>
        <li><strong>Win and upgrade.</strong><span>Beat the dealer to earn chips. Equal totals are a push. Cash out your chips in betting to buy upgrades for your run.</span></li>
      </ol>
      <button class="primary-action" @click="panel = null">Got it</button>
    </GameDialog>

    <GameDialog v-else-if="panel === 'stats'" title="Statistics" @close="panel = null">
      <div class="stats-highlight">
        <span>Best bankroll</span>
        <strong>${{ format(game.statistics.bestBankroll) }}</strong>
      </div>
      <div class="stats-grid">
        <div><span>Rounds played</span><strong>{{ game.statistics.rounds }}</strong></div>
        <div><span>Win rate</span><strong>{{ winRate }}%</strong></div>
        <div><span>Wins</span><strong>{{ game.statistics.wins }}</strong></div>
        <div><span>Losses</span><strong>{{ game.statistics.losses }}</strong></div>
        <div><span>Pushes</span><strong>{{ game.statistics.pushes }}</strong></div>
      </div>
    </GameDialog>

    <GameDialog v-else-if="panel === 'settings'" title="Settings" @close="panel = null">
      <div class="setting-group">
        <label for="volume" class="setting-label">Sound volume <span>{{ settings.volume }}%</span></label>
        <input id="volume" v-model.number="settings.volume" type="range" min="0" max="100" step="5" />
      </div>
      <div class="setting-group">
        <label class="setting-toggle"><span>Animations</span><input v-model="settings.animations" type="checkbox" /></label>
      </div>
      <div class="setting-group">
        <span class="setting-label">Table theme</span>
        <div class="theme-options">
          <button v-for="theme in themes" :key="theme.id" class="theme-option" :class="{ selected: settings.theme === theme.id }" :aria-pressed="settings.theme === theme.id" @click="settings.theme = theme.id">
            <span class="theme-swatch" :style="{ background: theme.color }"></span>{{ theme.label }}
          </button>
        </div>
      </div>
    </GameDialog>

    <GameDialog v-else-if="panel === 'new'" title="Start a new game?" @close="panel = null">
      <p class="dialog-intro">Starting over will replace your saved run. Your statistics and settings will be kept.</p>
      <div class="dialog-actions">
        <button class="secondary-action" @click="panel = null">Cancel</button>
        <button class="primary-action" @click="panel = null; game.start()">New Game</button>
      </div>
    </GameDialog>
  </div>
</template>
