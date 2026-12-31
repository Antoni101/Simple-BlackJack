<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useGameStore } from '../stores/game'
import { evaluateHand } from '../game'
import PlayingCard from './PlayingCard.vue'
import GameDialog from './GameDialog.vue'
import RoundHistory from './RoundHistory.vue'
const game = useGameStore()
const showHistory = ref(false)
watch(() => game.gameVisible, visible => { if (!visible) showHistory.value = false })
const fmt = (n:number) => n.toLocaleString('en-US',{maximumFractionDigits:2})
const dealerVisible = computed(() => game.dealerRevealed ? game.dealerValue : evaluateHand(game.dealerHand.filter(c=>!c.facedown)).total)
const chipsFor = (wager:number) => Math.min(6, Math.max(1, Math.ceil(wager / 50)))
const handStatus = (status:string) => ({active:'Your move',stood:'Standing',bust:'Bust',blackjack:'Blackjack'}[status] ?? status)
</script>

<template>
  <div v-show="game.gameVisible" class="table-screen" :style="{opacity:game.gameExpanded?1:0,transition:game.gameTransition}">
    <section class="blackjack-table" aria-label="Blackjack table">
      <header class="table-header">
        <div class="table-dealer">
          <span class="table-stage">Stage {{ game.currentDealer.stage }} · Round {{ game.roundNumber }}</span>
          <h2>{{ game.currentDealer.name }} <span v-if="game.currentDealer.boss" class="boss-mark">BOSS</span></h2>
          <span class="dealer-rule">{{ game.currentDealer.rule }}<template v-if="game.currentDealer.boss"> · Win bounty ${{ game.currentDealer.bounty }}</template></span>
        </div>
        <div class="table-wallet">
          <div><span>Cash</span><strong>${{ fmt(game.money) }}</strong></div>
          <div><span>Chips in play</span><strong>{{ fmt(game.chips) }}</strong></div>
          <button class="secondary-action table-history" @click="showHistory=true">History</button>
        </div>
      </header>

      <div class="table-felt" :class="{ 'boss-felt':game.currentDealer.boss }">
        <div class="table-zone dealer-zone">
          <div class="hand-label">Dealer <span class="hand-total">{{ dealerVisible }}<template v-if="!game.dealerRevealed"> + ?</template></span></div>
          <TransitionGroup name="deal-card" tag="div" class="table-cards dealer-cards" appear>
            <div v-for="card in game.dealerHand" :key="`${game.roundId}-${card.id}`" class="dealt-card" :style="{'--deal-delay':(game.dealDelays[card.id]??0)+'ms'}"><PlayingCard :card="card" :revealed="game.dealerRevealed" /></div>
          </TransitionGroup>
        </div>

        <div class="table-middle">
          <div v-if="game.phase==='ending'" class="table-result" :class="{ 'result-win': (game.lastRecord?.net??0)>0, 'result-loss': (game.lastRecord?.net??0)<0 }">
            <strong>{{ game.message || 'Round complete' }}</strong>
            <span>{{ (game.lastRecord?.net??0)>0?'+':(game.lastRecord?.net??0)<0?'−':'' }}${{ fmt(Math.abs(game.lastRecord?.net??0)) }} this round</span>
          </div>
          <div v-else class="felt-mark"><span>abBlackJack</span><small>BLACKJACK PAYS 3:2</small></div>
        </div>

        <div class="player-hands" :class="{'split-hands':game.hands.length>1}">
          <div v-for="(hand,index) in game.hands" :key="hand.id" class="table-zone player-zone" :class="{ 'active-hand':game.phase==='playing'&&index===game.activeHandIndex, 'hand-won':hand.result==='win'||hand.result==='blackjack','hand-lost':hand.result==='lose' }">
            <div class="hand-label">{{ game.hands.length>1?'Hand '+(index+1):'Your hand' }} <span class="hand-total">{{ evaluateHand(hand.cards).total }}<small v-if="evaluateHand(hand.cards).soft"> soft</small></span></div>
            <TransitionGroup name="deal-card" tag="div" class="table-cards player-cards" appear>
              <div v-for="card in hand.cards" :key="`${game.roundId}-${card.id}`" class="dealt-card" :style="{'--deal-delay':(game.dealDelays[card.id]??0)+'ms'}"><PlayingCard :card="card" :revealed="true" /></div>
            </TransitionGroup>
            <div class="hand-footer">
              <div class="chip-wager"><div class="chip-stack" aria-hidden="true"><i v-for="n in chipsFor(hand.wager)" :key="n" :style="{'--stack-index':n-1}" /></div><span>{{ fmt(hand.wager) }} chips</span></div>
              <span class="hand-status" :class="{'positive':hand.result==='win'||hand.result==='blackjack','negative':hand.result==='lose'}">{{ hand.result ? (hand.result==='tie'?'Push':hand.result==='lose'?'Lost':hand.result==='blackjack'?'Blackjack':'Won') : handStatus(hand.status) }}</span>
            </div>
          </div>
        </div>
      </div>

      <footer class="table-controls">
        <div class="run-resources"><span>♥ {{ game.lives }} extra {{ game.lives===1?'life':'lives' }}</span><span>↻ {{ game.redraws }} redraws</span><span v-if="game.boost">{{ game.boost==='challenge'?'50% bonus profit':'25% loss protection' }}</span></div>
        <div v-if="game.phase==='playing'" class="table-actions" :class="{ 'actions-disabled':game.dealing }">
          <button class="primary-action" :disabled="!game.canAct" @click="game.hit">Hit</button>
          <button class="secondary-action" :disabled="!game.canAct" @click="game.stand">Stand</button>
          <button class="secondary-action" :disabled="!game.canDouble" @click="game.doubleDown" title="Double your wager and draw one card">Double</button>
          <button class="secondary-action" :disabled="!game.canSplit" @click="game.split" title="Split a matching pair into two hands">Split</button>
          <button class="secondary-action" :disabled="!game.canRedraw" @click="game.redraw">Redraw</button>
        </div>
        <p v-else class="dealer-status">{{ game.phase==='dealer'?'Dealer is playing…':'Round complete' }}</p>
      </footer>
    </section>
    <GameDialog v-if="showHistory" title="Round history" @close="showHistory=false"><RoundHistory /></GameDialog>
  </div>
</template>
