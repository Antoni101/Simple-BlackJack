import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { createDeck, createUpgrades, getValue, toggleAce, checkOutcome, getInterest, getLoss, getReward, type Card } from '../game'

export const useGameStore = defineStore('blackjack', () => {
  const money = ref(500)
  const chips = ref(0)
  const upgrades = ref(createUpgrades())
  const deck = ref<Card[]>([])
  const playerHand = ref<Card[]>([])
  const dealerHand = ref<Card[]>([])
  const playerValue = computed(() => getValue(playerHand.value))
  const dealerValue = computed(() => getValue(dealerHand.value))

  const menuVisible = ref(true)
  const menuFading = ref(false)
  const started = ref(false)
  const betsVisible = ref(false)
  const shopVisible = ref(false)
  const gameVisible = ref(false)
  const gameExpanded = ref(false)
  const gameTransition = ref('0.5s')
  const optionsVisible = ref(false)
  const optionsExpanded = ref(false)
  const roundChoicesVisible = ref(false)
  const dealerRevealed = ref(false)
  const message = ref('')
  const messageVisible = ref(false)
  const alertTarget = ref<'chips' | 'money' | null>(null)
  const phase = ref<'menu' | 'waiting' | 'betting' | 'playing' | 'dealer' | 'ending' | 'choices' | 'over'>('menu')
  let canSay = true
  let optionsAnimation = 0

  function say(text: string) {
    if (!canSay) return
    canSay = false
    message.value = ''
    messageVisible.value = true
    Array.from(text).forEach((letter, i) => {
      setTimeout(() => { message.value += letter }, 100 + i * 20)
    })
    setTimeout(() => {
      messageVisible.value = false
      canSay = true
    }, 150 * text.length)
  }

  function alert(target: 'chips' | 'money') {
    if (alertTarget.value) return
    alertTarget.value = target
    setTimeout(() => { alertTarget.value = null }, 300)
  }

  function hideMenu() {
    menuFading.value = true
    setTimeout(() => { menuVisible.value = false }, 300)
  }

  function start() {
    if (phase.value !== 'menu') return
    phase.value = 'waiting'
    hideMenu()
    setTimeout(makeBets, 500)
  }

  function makeBets() {
    phase.value = 'waiting'
    roundChoicesVisible.value = false
    money.value += getInterest(money.value, upgrades.value[2].bought)
    setTimeout(() => {
      if (chips.value <= 0 && money.value <= 0) {
        phase.value = 'over'
        say('Gameover! No Money or Chips')
        setTimeout(() => window.location.reload(), 2000)
      } else {
        phase.value = 'betting'
        betsVisible.value = true
      }
    }, 500)
  }

  function buyChips(amount = 50) {
    if (phase.value !== 'betting' || money.value < amount) return
    money.value -= amount
    chips.value += amount
  }

  function sellChips(amount = 50) {
    if (phase.value !== 'betting' || chips.value < amount) return
    money.value += Math.round(amount)
    chips.value -= Math.round(amount)
  }

  function allChips() {
    sellChips(chips.value)
  }

  function toggleShop() {
    shopVisible.value = !shopVisible.value
  }

  function buyUpgrade(index: number) {
    const upgrade = upgrades.value[index]
    if (!upgrade || phase.value !== 'betting') return
    if (money.value >= upgrade.price) {
      money.value -= upgrade.price
      upgrade.bought++
      upgrade.price *= 2.5
    } else {
      alert('money')
    }
  }

  function done() {
    if (phase.value !== 'betting') return
    if (chips.value <= 0) {
      say('Must buy chips')
      alert('chips')
      return
    }
    betsVisible.value = false
    newRound()
  }

  function showOptions() {
    const animation = ++optionsAnimation
    optionsVisible.value = true
    setTimeout(() => {
      if (animation === optionsAnimation) optionsExpanded.value = true
    }, 300)
  }

  function hideOptions() {
    const animation = ++optionsAnimation
    optionsExpanded.value = false
    setTimeout(() => {
      if (animation === optionsAnimation) optionsVisible.value = false
    }, 300)
  }

  function newRound() {
    if (phase.value !== 'betting' && phase.value !== 'choices') return
    phase.value = 'playing'
    roundChoicesVisible.value = false
    shopVisible.value = false
    playerHand.value = []
    dealerHand.value = []
    dealerRevealed.value = false
    deck.value = createDeck()
    drawPlayer()
    drawPlayer()
    drawDealer(false)
    drawDealer(true)

    gameVisible.value = true
    gameTransition.value = '0.5s'
    setTimeout(() => { gameExpanded.value = true }, 500)
    if (playerValue.value > 21) {
      bust()
    } else {
      showOptions()
    }
  }

  function drawPlayer() {
    const card = deck.value.shift()
    if (card) playerHand.value.push(card)
  }

  function drawDealer(facedown: boolean) {
    const card = deck.value.shift()
    if (card) {
      card.facedown = facedown
      dealerHand.value.push(card)
    }
  }

  function hit() {
    if (phase.value !== 'playing') return
    drawPlayer()
    if (playerValue.value > 21) bust()
  }

  function stand() {
    if (phase.value !== 'playing') return
    if (playerValue.value > 21) {
      bust()
      return
    }
    phase.value = 'dealer'
    const interval = setInterval(() => {
      if (dealerValue.value < 17 && deck.value.length) {
        drawDealer(false)
      } else {
        clearInterval(interval)
        dealerRevealed.value = true
        settle(checkOutcome(playerValue.value, dealerValue.value))
      }
    }, 300)
  }

  function loseChips() {
    const loss = getLoss(chips.value, upgrades.value[0].bought)
    say('-' + loss + ' chips')
    chips.value += Math.round(-loss)
  }

  function bust() {
    say('Bust')
    loseChips()
    end()
  }

  function settle(result: 'win' | 'lose' | 'tie') {
    if (result === 'tie') {
      say('Push')
    } else if (result === 'win') {
      const reward = getReward(chips.value, upgrades.value[1].bought)
      const base = chips.value * 2
      if (upgrades.value[1].bought > 0) {
        say(`Player wins ${base}(+${reward - base}) chips`)
      } else {
        say(`Player wins ${reward} chips`)
      }
      chips.value += Math.round(reward)
    } else {
      say('Player Loses')
      loseChips()
    }
    end()
  }

  function end() {
    phase.value = 'ending'
    hideOptions()
    setTimeout(() => {
      gameTransition.value = '0.3s'
      gameExpanded.value = false
      setTimeout(() => { gameVisible.value = false }, 300)
      setTimeout(() => {
        if (chips.value > 0) {
          phase.value = 'choices'
          roundChoicesVisible.value = true
        } else {
          makeBets()
        }
      }, 500)
    }, 2000)
  }

  return {
    money, chips, upgrades, playerHand, dealerHand, playerValue, dealerValue,
    menuVisible, menuFading, started, betsVisible, shopVisible, gameVisible,
    gameExpanded, gameTransition, optionsVisible, optionsExpanded, roundChoicesVisible,
    dealerRevealed, message, messageVisible, alertTarget,
    start, makeBets, buyChips, sellChips, allChips, toggleShop, buyUpgrade,
    done, newRound, hit, stand, toggleAce,
  }
})
