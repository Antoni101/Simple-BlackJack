<script setup lang="ts">
import { computed, ref } from 'vue'
import { useGameStore } from '../stores/game'
import { usePreferencesStore } from '../stores/preferences'
import GameDialog from './GameDialog.vue'
import RoundHistory from './RoundHistory.vue'
import { achievements } from '../progression'

const game = useGameStore()
const settings = usePreferencesStore()
const menuExpanded = ref(false)
const statsTab = ref<'overview'|'history'|'achievements'>('overview')
const panel = ref<'help' | 'stats' | 'settings' | 'new' | null>(null)
const winRate = computed(() => game.statistics.rounds ? Math.round(game.statistics.wins / game.statistics.rounds * 100) : 0)
const themes = [
  { id: 'purple', label: 'Classic', color: '#663399', unlock: undefined },
  { id: 'felt', label: 'Casino', color: '#174d3d', unlock: undefined },
  { id: 'midnight', label: 'Midnight', color: '#222c44', unlock: undefined },
  { id: 'ruby', label: 'Ruby', color: '#742f47', unlock: 'natural' },
  { id: 'gold', label: 'Gold', color: '#665126', unlock: 'bankroll' },
] as const

const backs = [
  { id:'classic', label:'Classic', unlock:undefined },
  { id:'royal', label:'Royal',unlock:'first-win' },
  { id:'neon', label:'Neon',unlock:'ten' },
  { id:'gold', label:'Gold',unlock:'boss' },
] as const
function isUnlocked(item: {unlock?: keyof typeof game.unlocked}) { return !item.unlock || game.unlocked[item.unlock] }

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
        <li><strong>Play your hand.</strong><span>Number cards are face value, J, Q and K are 10, and Aces can be 1 or 11. Aces automatically count as 1 or 11, whichever is best without busting.</span></li>
        <li><strong>Hit or stand.</strong><span>Hit draws another card. Stand ends your hand. Double uses matching cash and draws one last card. Split matching ranks into two hands. Going over 21 is a bust.</span></li>
        <li><strong>Win and upgrade.</strong><span>A win pays 1:1 profit; a natural blackjack pays 3:2. Equal totals push. Minimum bets increase with stages and bankroll. Buy upgrades, face a boss every five rounds, and accept optional events every three rounds.</span></li>
      </ol>
      <button class="primary-action" @click="panel = null">Got it</button>
    </GameDialog>

    <GameDialog v-else-if="panel === 'stats'" title="Statistics" @close="panel = null">
      <nav class="stats-tabs" aria-label="Statistics sections"><button v-for="tab in (['overview','history','achievements'] as const)" :key="tab" class="secondary-action" :class="{ 'selected-tab':statsTab===tab }" @click="statsTab=tab">{{ tab }}</button></nav>
      <template v-if="statsTab==='overview'">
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
        <div><span>Blackjacks</span><strong>{{ game.statistics.blackjacks }}</strong></div>
        <div><span>Boss wins</span><strong>{{ game.statistics.bossWins }}</strong></div>
        <div><span>Best streak</span><strong>{{ game.statistics.bestStreak }}</strong></div>
      </div>
      </template>
      <RoundHistory v-else-if="statsTab==='history'" />
      <div v-else class="achievement-list">
        <article v-for="achievement in achievements" :key="achievement.id" class="achievement-item" :class="{ earned:game.unlocked[achievement.id] }">
          <span class="achievement-icon">{{ game.unlocked[achievement.id]?'✓':'◇' }}</span>
          <div><strong>{{ achievement.name }}</strong><p>{{ achievement.description }}</p><small>{{ achievement.reward }}</small></div>
          <span class="achievement-state">{{ game.unlocked[achievement.id]?'Unlocked':'Locked' }}</span>
        </article>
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
          <button v-for="theme in themes" :key="theme.id" class="theme-option" :class="{ selected: settings.theme === theme.id }" :aria-pressed="settings.theme === theme.id" :disabled="!isUnlocked(theme)" @click="settings.theme = theme.id">
            <span class="theme-swatch" :style="{ background: theme.color }"></span>{{ theme.label }}<small v-if="!isUnlocked(theme)">Locked</small>
          </button>
        </div>
      </div>
      <div class="setting-group">
        <span class="setting-label">Card backs</span>
        <div class="theme-options">
          <button v-for="back in backs" :key="back.id" class="theme-option" :class="{ selected:settings.cardBack===back.id }" :disabled="!isUnlocked(back)" :aria-pressed="settings.cardBack===back.id" @click="settings.cardBack=back.id">
            <span class="back-preview" :data-back="back.id">ab.</span>{{ back.label }}<small v-if="!isUnlocked(back)">Locked</small>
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
