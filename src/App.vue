<script setup lang="ts">
import { onMounted } from 'vue'
import { useGameStore } from './stores/game'
import PlayingCard from './components/PlayingCard.vue'

const game = useGameStore()

onMounted(() => {
  requestAnimationFrame(() => { game.started = true })
})
</script>

<template>
  <p
    id="money"
    class="text-center"
    :style="{
      display: game.betsVisible ? 'block' : 'none',
      color: game.alertTarget === 'money' ? 'red' : undefined,
      transform: game.alertTarget === 'money' ? 'scale(1.2)' : 'scale(1)',
    }"
  >${{ game.money }}</p>
  <button id="shopBtn" :style="{ display: game.betsVisible ? 'block' : 'none' }" @click="game.toggleShop">Shop</button>

  <button id="continueBtn" :style="{ display: game.roundChoicesVisible ? 'block' : 'none' }" @click="game.newRound">Continue? (chips + 25%)</button>
  <button id="newroundBtn" :style="{ display: game.roundChoicesVisible ? 'block' : 'none' }" @click="game.makeBets">New Round</button>

  <div id="menu" :style="{ display: game.menuVisible ? 'block' : 'none', opacity: game.menuFading ? 0 : 1, transition: '0.3s' }">
    <button id="startBtn" :style="{ opacity: game.started ? 1 : 0 }" @click="game.start">New Game</button>
  </div>

  <div id="bets" :style="{ display: game.betsVisible ? 'block' : 'none' }">
    <button id="opA" class="operator" @click="game.sellChips(50)">-</button>{{ ' ' }}
    <button
      id="chips"
      class="bet"
      :style="{
        color: game.alertTarget === 'chips' ? 'red' : undefined,
        transform: game.alertTarget === 'chips' ? 'scale(1.2)' : undefined,
      }"
      @click="game.allChips"
    >❂{{ game.chips }}</button>{{ ' ' }}
    <button id="opB" class="operator" @click="game.buyChips(50)">+</button>{{ ' ' }}
    <button id="doneBtn" @click="game.done">✓</button>
  </div>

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

  <div id="shop" class="text-center overflow-y-auto" :style="{ display: game.shopVisible ? 'block' : 'none' }">
    <div v-for="(upgrade, index) in game.upgrades" :key="upgrade.desc" class="eachUpgrade flex">
      <p class="shopText">{{ upgrade.desc }}</p>
      <button class="buyBtns" @click="game.buyUpgrade(index)">${{ upgrade.price }}</button>
    </div>
  </div>
</template>
