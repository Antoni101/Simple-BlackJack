import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { createDeck, createUpgrades, getValue, toggleAce, checkOutcome, getInterest, getLoss, getReward, adjustBet, roundCash, type Card } from '../game.ts'
import { defaultStats, isSavedRun, keys, readLocal, writeLocal, type SavedRun, type Statistics } from '../persistence.ts'
import { usePreferencesStore } from './preferences.ts'

type Phase = 'menu' | 'waiting' | 'betting' | 'playing' | 'dealer' | 'ending' | 'choices' | 'over'

export const useGameStore = defineStore('blackjack', () => {
  const preferences = usePreferencesStore()
  const money = ref(500)
  const chips = ref(0)
  const upgrades = ref(createUpgrades())
  const deck = ref<Card[]>([])
  const playerHand = ref<Card[]>([])
  const dealerHand = ref<Card[]>([])
  const playerValue = computed(() => getValue(playerHand.value))
  const dealerValue = computed(() => getValue(dealerHand.value))
  const bankroll = computed(() => roundCash(money.value + chips.value))
  const initialSaved = readLocal<unknown>(keys.run, null)
  const savedRun = ref<SavedRun | null>(isSavedRun(initialSaved) ? initialSaved : null)
  const statistics = ref<Statistics>({ ...defaultStats(), ...readLocal<Partial<Statistics>>(keys.stats, {}) })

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
  const phase = ref<Phase>('menu')
  let canSay = true
  let optionsAnimation = 0
  const timers = new Set<ReturnType<typeof setTimeout>>()

  function later(callback: () => void, ms: number) {
    const timer = setTimeout(() => {
      timers.delete(timer)
      callback()
    }, ms)
    timers.add(timer)
  }

  function motion(ms: number) { return preferences.animations ? ms : 0 }

  function cancelTimers() {
    for (const timer of timers) clearTimeout(timer)
    timers.clear()
    optionsAnimation++
    canSay = true
    messageVisible.value = false
    message.value = ''
    alertTarget.value = null
  }

  function saveRun() {
    if (phase.value === 'menu' || phase.value === 'over') return
    const run: SavedRun = {
      version: 1, money: money.value, chips: chips.value,
      upgrades: upgrades.value.map(u => ({ ...u })),
      deck: deck.value.map(c => ({ ...c })),
      playerHand: playerHand.value.map(c => ({ ...c })),
      dealerHand: dealerHand.value.map(c => ({ ...c })),
      dealerRevealed: dealerRevealed.value,
      phase: phase.value === 'waiting' ? 'betting' : phase.value,
    }
    savedRun.value = run
    writeLocal(keys.run, run)
  }

  watch([money, chips, upgrades, deck, playerHand, dealerHand, dealerRevealed, phase], () => {
    saveRun()
    if (phase.value !== 'menu' && bankroll.value > statistics.value.bestBankroll) {
      statistics.value.bestBankroll = bankroll.value
    }
  }, { deep: true })
  watch(statistics, value => writeLocal(keys.stats, value), { deep: true })

  function say(text: string) {
    if (!canSay) return
    canSay = false
    message.value = preferences.animations ? '' : text
    messageVisible.value = true
    if (preferences.animations) Array.from(text).forEach((letter, i) => {
      later(() => { message.value += letter }, 100 + i * 20)
    })
    later(() => {
      messageVisible.value = false
      canSay = true
    }, Math.max(900, 150 * text.length))
  }

  function alert(target: 'chips' | 'money') {
    if (alertTarget.value) return
    alertTarget.value = target
    later(() => { alertTarget.value = null }, 300)
  }

  function hideMenu() {
    menuFading.value = true
    later(() => { menuVisible.value = false }, motion(300))
  }

  function resetPresentation() {
    betsVisible.value = false
    shopVisible.value = false
    gameVisible.value = false
    gameExpanded.value = false
    optionsVisible.value = false
    optionsExpanded.value = false
    roundChoicesVisible.value = false
  }

  function start() {
    if (phase.value !== 'menu') return
    cancelTimers()
    resetPresentation()
    money.value = 500
    chips.value = 0
    upgrades.value = createUpgrades()
    deck.value = []
    dealerHand.value = []
    playerHand.value = []
    dealerRevealed.value = false
    phase.value = 'waiting'
    hideMenu()
    saveRun()
    later(makeBets, motion(500))
  }

  function returnToMenu() {
    saveRun()
    cancelTimers()
    resetPresentation()
    phase.value = 'menu'
    menuVisible.value = true
    menuFading.value = false
  }

  function resume() {
    if (phase.value !== 'menu' || !savedRun.value) return
    const run = savedRun.value
    cancelTimers()
    resetPresentation()
    money.value = run.money
    chips.value = run.chips
    upgrades.value = run.upgrades.map(u => ({ ...u }))
    deck.value = run.deck.map(c => ({ ...c }))
    playerHand.value = run.playerHand.map(c => ({ ...c }))
    dealerHand.value = run.dealerHand.map(c => ({ ...c }))
    dealerRevealed.value = run.dealerRevealed
    phase.value = run.phase
    hideMenu()
    if (run.phase === 'betting') {
      showBets()
    } else if (run.phase === 'choices') {
      roundChoicesVisible.value = true
    } else if (run.phase === 'ending') {
      finishRound()
    } else {
      gameVisible.value = true
      gameExpanded.value = true
      if (run.phase === 'playing') {
        showOptions()
      } else {
        finishDealer()
      }
    }
  }

  function showBets() {
    if (chips.value <= 0 && money.value <= 0) {
      phase.value = 'over'
      savedRun.value = null
      writeLocal(keys.run, null)
      say('Gameover! No Money or Chips')
      later(returnToMenu, 2000)
    } else {
      phase.value = 'betting'
      betsVisible.value = true
    }
  }

  function makeBets() {
    phase.value = 'waiting'
    roundChoicesVisible.value = false
    money.value = roundCash(money.value + getInterest(money.value, upgrades.value[2].bought))
    later(showBets, motion(500))
  }

  function changeBet(change: number) {
    if (phase.value !== 'betting') return
    const result = adjustBet(money.value, chips.value, change)
    money.value = result.money
    chips.value = result.chips
  }

  function buyChips(amount = 50) { changeBet(Math.max(0, amount)) }
  function sellChips(amount = 50) { changeBet(-Math.max(0, amount)) }
  function allChips() { sellChips(chips.value) }
  function allIn() { buyChips(money.value) }

  function toggleShop() {
    if (phase.value === 'betting') shopVisible.value = !shopVisible.value
  }

  function buyUpgrade(index: number) {
    const upgrade = upgrades.value[index]
    if (!upgrade || phase.value !== 'betting') return
    if (money.value >= upgrade.price) {
      money.value = roundCash(money.value - upgrade.price)
      upgrade.bought++
      upgrade.price = roundCash(upgrade.price * 2.5)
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
    later(() => {
      if (animation === optionsAnimation) optionsExpanded.value = true
    }, motion(300))
  }

  function hideOptions() {
    const animation = ++optionsAnimation
    optionsExpanded.value = false
    later(() => {
      if (animation === optionsAnimation) optionsVisible.value = false
    }, motion(300))
  }

  function newRound() {
    if (phase.value !== 'betting' && phase.value !== 'choices') return
    phase.value = 'playing'
    roundChoicesVisible.value = false
    shopVisible.value = false
    betsVisible.value = false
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
    later(() => { gameExpanded.value = true }, motion(500))
    if (playerValue.value > 21) bust()
    else showOptions()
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

  function changeAce(card: Card) {
    if (phase.value === 'playing') toggleAce(card)
  }

  function stand() {
    if (phase.value !== 'playing') return
    if (playerValue.value > 21) {
      bust()
      return
    }
    phase.value = 'dealer'
    hideOptions()
    finishDealer()
  }

  function finishDealer() {
    later(() => {
      if (phase.value !== 'dealer') return
      if (dealerValue.value < 17 && deck.value.length) {
        drawDealer(false)
        finishDealer()
      } else {
        dealerRevealed.value = true
        settle(checkOutcome(playerValue.value, dealerValue.value))
      }
    }, preferences.animations ? 300 : 25)
  }

  function loseChips() {
    const rawLoss = getLoss(chips.value, upgrades.value[0].bought)
    const roundedLoss = Number.isInteger(chips.value) ? -Math.round(-rawLoss) : roundCash(rawLoss)
    const loss = Math.max(0, Math.min(chips.value, roundedLoss))
    chips.value = roundCash(chips.value - loss)
  }

  function bust() {
    say('Bust')
    loseChips()
    record('lose')
    end()
  }

  function record(result: 'win' | 'lose' | 'tie') {
    statistics.value.rounds++
    if (result === 'win') statistics.value.wins++
    else if (result === 'lose') statistics.value.losses++
    else statistics.value.pushes++
    statistics.value.bestBankroll = Math.max(statistics.value.bestBankroll, bankroll.value)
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
      chips.value = roundCash(chips.value + (Number.isInteger(chips.value) ? Math.round(reward) : roundCash(reward)))
    } else {
      say('Player Loses')
      loseChips()
    }
    record(result)
    end()
  }

  function finishRound() {
    gameTransition.value = '0.3s'
    gameExpanded.value = false
    later(() => { gameVisible.value = false }, motion(300))
    later(() => {
      if (chips.value > 0) {
        phase.value = 'choices'
        roundChoicesVisible.value = true
      } else {
        makeBets()
      }
    }, motion(500))
  }

  function end() {
    phase.value = 'ending'
    hideOptions()
    later(finishRound, preferences.animations ? 2000 : 900)
  }

  return {
    money, chips, bankroll, upgrades, playerHand, dealerHand, playerValue, dealerValue,
    menuVisible, menuFading, started, betsVisible, shopVisible, gameVisible,
    gameExpanded, gameTransition, optionsVisible, optionsExpanded, roundChoicesVisible,
    dealerRevealed, message, messageVisible, alertTarget, phase, savedRun, statistics,
    start, resume, returnToMenu, makeBets, buyChips, sellChips, allChips, allIn, toggleShop, buyUpgrade,
    done, newRound, hit, stand, toggleAce: changeAce,
  }
})
