<script setup lang="ts">
import { ref } from 'vue'
import { useGameStore } from '../stores/game'
import GameDialog from './GameDialog.vue'
import EventOffer from './EventOffer.vue'

const game = useGameStore()
const amount = ref(50)
const denominations = [10, 25, 50, 100, 250]
const format = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 })
</script>

<template>
  <div v-if="game.betsVisible" class="betting-screen">
    <section class="betting-panel" aria-labelledby="betting-title">
      <header class="betting-header">
        <div><span class="table-stage">Stage {{ game.nextDealer.stage }} · Round {{ game.runRounds + 1 }}</span><h2 id="betting-title">Place your bet</h2><p>Minimum bet: {{ game.minBet }} chips</p></div>
        <button class="secondary-action shop-link" @click="game.toggleShop">Upgrades</button>
      </header>

      <div v-if="game.nextDealer.boss" class="boss-preview"><strong>{{ game.nextDealer.name }}</strong><span>{{ game.nextDealer.rule }} · ${{ game.nextDealer.bounty }} bounty</span></div>
      <EventOffer />
      <p v-if="game.messageVisible && game.message.includes('Extra life')" class="positive">{{ game.message }}</p>
      <div class="betting-balances">
        <div class="balance-card">
          <span>Cash available</span>
          <strong class="cash-value" :class="{ 'value-alert': game.alertTarget === 'money' }">${{ format(game.money) }}</strong>
        </div>
        <div class="balance-card bet-card">
          <span>Current bet</span>
          <strong :class="{ 'value-alert': game.alertTarget === 'chips' }">{{ format(game.chips) }} <small>chips</small></strong>
        </div>
      </div>

      <div class="bet-total"><span>Total bankroll</span><strong>${{ format(game.bankroll) }}</strong></div>
      <div class="chip-picker" aria-label="Select chip value">
        <button v-for="value in denominations" :key="value" class="chip" :class="{ selected: amount === value }" :aria-pressed="amount === value" data-sfx="chip" @click="amount = value">{{ value }}</button>
      </div>
      <div class="bet-adjustments">
        <button class="secondary-action" :disabled="game.chips <= 0" data-sfx="chip" @click="game.sellChips(amount)">− {{ amount }}</button>
        <button class="secondary-action" :disabled="game.money <= 0" data-sfx="chip" @click="game.buyChips(amount)">+ {{ amount }}</button>
      </div>
      <div class="bet-shortcuts">
        <button class="text-action" :disabled="game.chips <= 0" data-sfx="chip" @click="game.allChips">Clear bet</button>
        <button class="text-action" :disabled="game.money <= 0" data-sfx="chip" @click="game.allIn">All in</button>
      </div>
      <button class="primary-action deal-button" :disabled="!game.canDeal" @click="game.done">Deal cards <span v-if="game.chips > 0">· {{ format(game.chips) }} chips</span></button>
    </section>

    <GameDialog v-if="game.shopVisible" title="Upgrades" @close="game.toggleShop">
      <p class="dialog-intro">Available cash: <strong class="cash-value">${{ format(game.money) }}</strong></p>
      <div class="upgrade-list">
        <div v-for="(upgrade, index) in game.upgrades" :key="upgrade.desc" class="upgrade-row">
          <div><strong>{{ ['Loss protection', 'Win multiplier', 'Interest', 'Extra life', 'Card redraw'][index] }}</strong><p>{{ upgrade.desc }}</p><small v-if="index===3">{{ game.lives }} available</small><small v-else-if="index===4">{{ game.redraws }} available</small><small v-else>Level {{ upgrade.bought }}</small></div>
          <button class="secondary-action buy-upgrade" :disabled="game.money < upgrade.price" data-sfx="chip" @click="game.buyUpgrade(index)">${{ format(upgrade.price) }}</button>
        </div>
      </div>
    </GameDialog>
  </div>
</template>
