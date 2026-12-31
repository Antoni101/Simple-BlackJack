import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { createDeck, createUpgrades, evaluateHand, resolveHand, getInterest, adjustBet, roundCash, type Card, type PlayerHand } from '../game.ts'
import { defaultStats, migrateRun, keys, readLocal, writeLocal, type SavedRun, type Statistics, type RoundRecord } from '../persistence.ts'
import { events, dealerForRound, minimumBet, type EventId, type Boost } from '../progression.ts'
import { usePreferencesStore } from './preferences.ts'
import { playSound } from '../sound.ts'

type Phase = 'menu' | 'waiting' | 'betting' | 'playing' | 'dealer' | 'ending' | 'choices' | 'over'

export const useGameStore = defineStore('blackjack', () => {
  const preferences = usePreferencesStore()
  const money = ref(500)
  const chips = ref(0)
  const upgrades = ref(createUpgrades())
  const deck = ref<Card[]>([])
  const hands = ref<PlayerHand[]>([])
  const activeHandIndex = ref(0)
  const dealerHand = ref<Card[]>([])
  const playerHand = computed(() => hands.value[activeHandIndex.value]?.cards ?? [])
  const playerValue = computed(() => evaluateHand(playerHand.value).total)
  const dealerValue = computed(() => evaluateHand(dealerHand.value).total)
  const bankroll = computed(() => roundCash(money.value + chips.value))
  const savedRun = ref<SavedRun | null>(migrateRun(readLocal<unknown>(keys.run, null)))
  const statistics = ref<Statistics>({ ...defaultStats(), ...readLocal<Partial<Statistics>>(keys.stats, {}) })
  const history = ref<RoundRecord[]>(readLocal<RoundRecord[]>(keys.history, []) ?? [])
  const runRounds = ref(0)
  const roundNumber = ref(1)
  const lives = ref(0)
  const redraws = ref(0)
  const lastBet = ref(0)
  const offer = ref<EventId | null>(null)
  const boost = ref<Boost>(null)
  const nextDealer = computed(() => dealerForRound(runRounds.value + 1))
  const currentDealer = computed(() => dealerForRound(roundNumber.value))
  const minBet = computed(() => minimumBet(runRounds.value + 1, bankroll.value, boost.value))
  const event = computed(() => offer.value ? events[offer.value] : null)
  const unlocked = computed(() => ({
    'first-win': statistics.value.wins > 0,
    natural: statistics.value.blackjacks > 0,
    boss: statistics.value.bossWins > 0,
    ten: statistics.value.rounds >= 10,
    bankroll: statistics.value.bestBankroll >= 1500,
    streak: statistics.value.bestStreak >= 3,
    split: statistics.value.splitWins > 0,
  }))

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
  const roundId = ref(0)
  const dealDelays = ref<Record<string, number>>({})
  const dealing = ref(false)
  const message = ref('')
  const messageVisible = ref(false)
  const alertTarget = ref<'chips' | 'money' | null>(null)
  const phase = ref<Phase>('menu')
  const activeHand = computed(() => hands.value[activeHandIndex.value])
  const canAct = computed(() => phase.value === 'playing' && !dealing.value && activeHand.value?.status === 'active')
  const canDouble = computed(() => !!(canAct.value && activeHand.value.cards.length === 2 && money.value >= activeHand.value.wager && deck.value.length))
  const canSplit = computed(() => !!(canDouble.value && hands.value.length === 1 && deck.value.length >= 2 &&
    activeHand.value.cards[0].rank === activeHand.value.cards[1].rank))
  const canRedraw = computed(() => !!(canAct.value && redraws.value > 0 && deck.value.length && activeHand.value.cards.length))
  const canDeal = computed(() => phase.value === 'betting' && !offer.value && chips.value > 0 && chips.value >= minBet.value)
  const lastRecord = computed(() => history.value[0])
  const timers = new Set<ReturnType<typeof setTimeout>>()
  let optionsAnimation = 0

  function later(callback: () => void, ms: number) {
    const timer = setTimeout(() => { timers.delete(timer); callback() }, ms)
    timers.add(timer)
  }
  function motion(ms: number) { return preferences.animations ? ms : 0 }
  function cancelTimers() {
    timers.forEach(clearTimeout); timers.clear()
    optionsAnimation++
    dealing.value = false
    messageVisible.value = false
    message.value = ''
    alertTarget.value = null
  }
  function saveRun() {
    if (phase.value === 'menu' || phase.value === 'over') return
    const run: SavedRun = {
      version: 2, money: money.value, chips: chips.value, upgrades: upgrades.value.map(u => ({...u})),
      deck: deck.value.map(c => ({...c})),
      hands: hands.value.map(h => ({...h, cards: h.cards.map(c => ({...c}))})),
      activeHandIndex: activeHandIndex.value,
      dealerHand: dealerHand.value.map(c => ({...c})), dealerRevealed: dealerRevealed.value,
      phase: phase.value === 'waiting' ? 'betting' : phase.value,
      runRounds: runRounds.value, roundNumber: roundNumber.value, lives: lives.value,
      redraws: redraws.value, lastBet: lastBet.value, offer: offer.value, boost: boost.value,
    }
    savedRun.value = run
    writeLocal(keys.run, run)
  }
  watch([money, chips, upgrades, deck, hands, activeHandIndex, dealerHand, dealerRevealed, phase, runRounds, roundNumber, lives, redraws, lastBet, offer, boost], () => {
    saveRun()
    if (phase.value !== 'menu' && bankroll.value > statistics.value.bestBankroll) statistics.value.bestBankroll = bankroll.value
  }, {deep:true})
  watch(statistics, value => writeLocal(keys.stats, value), {deep:true})
  watch(history, value => writeLocal(keys.history, value), {deep:true})

  function say(text: string) {
    message.value = text; messageVisible.value = true
    later(() => { if (message.value === text) messageVisible.value = false }, 2600)
  }
  function hideMenu() {
    menuFading.value = true
    later(() => { menuVisible.value = false }, motion(300))
  }
  function resetPresentation() {
    betsVisible.value = false; shopVisible.value = false; gameVisible.value = false
    gameExpanded.value = false; optionsVisible.value = false; optionsExpanded.value = false
    roundChoicesVisible.value = false
  }
  function start() {
    if (phase.value !== 'menu') return
    cancelTimers(); resetPresentation()
    money.value = 500; chips.value = 0; upgrades.value = createUpgrades(); deck.value = []
    hands.value = []; activeHandIndex.value = 0; dealerHand.value = []; dealerRevealed.value = false
    runRounds.value = 0; roundNumber.value = 1; lives.value = 0; redraws.value = 0; lastBet.value = 0
    offer.value = null; boost.value = null
    phase.value = 'waiting'; hideMenu(); saveRun()
    later(makeBets, motion(500))
  }
  function returnToMenu() {
    saveRun(); cancelTimers(); resetPresentation()
    phase.value = 'menu'; menuVisible.value = true; menuFading.value = false
  }
  function resume() {
    if (phase.value !== 'menu' || !savedRun.value) return
    const run = savedRun.value
    cancelTimers(); resetPresentation(); dealDelays.value = {}; roundId.value++
    money.value = run.money; chips.value = run.chips; upgrades.value = run.upgrades.map(u => ({...u}))
    deck.value = run.deck.map(c => ({...c}))
    hands.value = run.hands.map(h => ({...h, cards: h.cards.map(c => ({...c}))}))
    activeHandIndex.value = run.activeHandIndex
    dealerHand.value = run.dealerHand.map(c => ({...c})); dealerRevealed.value = run.dealerRevealed
    runRounds.value = run.runRounds; roundNumber.value = run.roundNumber; lives.value = run.lives
    redraws.value = run.redraws; lastBet.value = run.lastBet; offer.value = run.offer; boost.value = run.boost
    phase.value = run.phase; hideMenu()
    if (run.phase === 'betting') showBets()
    else if (run.phase === 'choices') roundChoicesVisible.value = true
    else if (run.phase === 'ending') finishRound()
    else {
      gameVisible.value = true; gameExpanded.value = true
      if (run.phase === 'playing') checkInitial()
      else finishDealer()
    }
  }
  function rescue() {
    if (bankroll.value > 0 || lives.value <= 0) return false
    lives.value--; money.value = 150
    say('Extra life used · $150 restored')
    return true
  }
  function showBets() {
    rescue()
    if (bankroll.value <= 0) {
      phase.value = 'over'; betsVisible.value=false; shopVisible.value=false; roundChoicesVisible.value=false; savedRun.value = null; writeLocal(keys.run, null)
      say('Game over! No money or chips.'); later(returnToMenu, 2000)
    } else { phase.value = 'betting'; betsVisible.value = true }
  }
  function makeBets() {
    if (phase.value !== 'waiting' && phase.value !== 'choices' && phase.value !== 'ending') return
    phase.value = 'waiting'; roundChoicesVisible.value = false
    later(showBets, motion(500))
  }
  function changeBet(change: number) {
    if (phase.value !== 'betting' && phase.value !== 'choices') return
    const result = adjustBet(money.value, chips.value, change)
    money.value = result.money; chips.value = result.chips
  }
  function buyChips(amount=50) { changeBet(Math.max(0,amount)) }
  function sellChips(amount=50) { changeBet(-Math.max(0,amount)) }
  function allChips() { sellChips(chips.value) }
  function allIn() { buyChips(money.value) }
  function toggleShop() { if (phase.value === 'betting') shopVisible.value = !shopVisible.value }
  function buyUpgrade(index:number) {
    const u = upgrades.value[index]
    if (!u || phase.value !== 'betting' || money.value < u.price) return
    money.value = roundCash(money.value-u.price); u.bought++; u.price = roundCash(u.price*2.5)
    if (index===3) lives.value++
    if (index===4) redraws.value++
    if (bankroll.value<=0 && offer.value!=='gift') showBets()
  }
  function chooseEvent(accept: boolean) {
    if (!offer.value || !['betting','choices'].includes(phase.value)) return
    if (accept) {
      if (offer.value === 'gift') money.value += 75
      else if (offer.value === 'redraw') redraws.value++
      else boost.value = offer.value
    }
    offer.value = null
  }
  function done() { if (canDeal.value) newRound() }
  function repeatBet() {
    if (phase.value !== 'choices' || offer.value) return
    const desired = Math.min(bankroll.value, Math.max(minBet.value, lastBet.value))
    changeBet(desired - chips.value)
    newRound()
  }
  function showOptions() {
    const id=++optionsAnimation; optionsVisible.value=true
    later(()=>{ if(id===optionsAnimation) optionsExpanded.value=true },motion(300))
  }
  function hideOptions() {
    const id=++optionsAnimation; optionsExpanded.value=false
    later(()=>{ if(id===optionsAnimation) optionsVisible.value=false },motion(300))
  }
  function animateDeal(card: Card, delay: number) {
    dealDelays.value[card.id]=motion(delay)
    const soundDelay=preferences.animations?delay:Math.round(delay/3)
    if(soundDelay) later(()=>playSound('card-deal',preferences.volume),soundDelay)
    else playSound('card-deal',preferences.volume)
  }
  function drawTo(hand: PlayerHand, delay=0) {
    const card=deck.value.shift()
    if(card){ card.facedown=false; animateDeal(card,delay); hand.cards.push(card) }
  }
  function drawDealer(hidden: boolean, delay=0) {
    const card=deck.value.shift()
    if(card){card.facedown=hidden; animateDeal(card,delay); dealerHand.value.push(card)}
  }
  function newRound() {
    if (!['betting','choices'].includes(phase.value) || offer.value || chips.value <= 0 || chips.value < minBet.value) return
    phase.value='playing'; roundNumber.value=runRounds.value+1; roundId.value++
    dealDelays.value={}; dealing.value=preferences.animations; roundChoicesVisible.value=false
    shopVisible.value=false; betsVisible.value=false; lastBet.value=chips.value; messageVisible.value=false
    hands.value=[{id:1,cards:[],wager:chips.value,status:'active',fromSplit:false,doubled:false,naturalEligible:true}]
    activeHandIndex.value=0; dealerHand.value=[]; dealerRevealed.value=false; deck.value=createDeck()
    drawTo(hands.value[0],0); drawTo(hands.value[0],240); drawDealer(false,120); drawDealer(true,360)
    gameVisible.value=true; gameTransition.value='0.5s'
    if(preferences.animations){
      later(()=>{gameExpanded.value=true},16)
      later(()=>{dealing.value=false; checkInitial()},740)
    } else {gameExpanded.value=true; checkInitial()}
  }
  function checkInitial() {
    if (phase.value!=='playing') return
    const house=evaluateHand(dealerHand.value)
    const hand=activeHand.value
    if(!hand) return
    if(hand.naturalEligible && !hand.fromSplit && evaluateHand(hand.cards).natural) hand.status='blackjack'
    if(house.natural || hands.value.every(h=>h.status!=='active')) {
      phase.value='dealer'; finishDealer()
    } else if(hand.status==='active') showOptions()
    else advanceHand()
  }
  function advanceHand() {
    const next=hands.value.findIndex(h=>h.status==='active')
    if(next!==-1) {activeHandIndex.value=next; showOptions(); return}
    phase.value='dealer'; hideOptions(); finishDealer()
  }
  function evaluateActive() {
    const h=activeHand.value; if(!h) return
    const val=evaluateHand(h.cards)
    if(val.bust) { h.status='bust'; advanceHand() }
    else if(val.total===21){h.status='stood';advanceHand()}
  }
  function hit() {
    if(!canAct.value || !deck.value.length) return
    activeHand.value.naturalEligible=false
    drawTo(activeHand.value); evaluateActive()
  }
  function stand() {
    if(!canAct.value) return
    activeHand.value.status='stood'; advanceHand()
  }
  function doubleDown() {
    if(!canDouble.value) return
    const h=activeHand.value
    money.value=roundCash(money.value-h.wager); chips.value=roundCash(chips.value+h.wager)
    h.wager=roundCash(h.wager*2); h.doubled=true; h.naturalEligible=false
    drawTo(h); h.status=evaluateHand(h.cards).bust?'bust':'stood'; advanceHand()
  }
  function split() {
    if(!canSplit.value) return
    const h=activeHand.value; const splitAces=h.cards[0].rank==='A'; const second=h.cards.pop()!
    money.value=roundCash(money.value-h.wager); chips.value=roundCash(chips.value+h.wager)
    h.fromSplit=true; h.naturalEligible=false
    const newHand: PlayerHand={id:2,cards:[second],wager:h.wager,status:'active',fromSplit:true,doubled:false,naturalEligible:false}
    hands.value.push(newHand)
    drawTo(h,0); drawTo(hands.value[1],120)
    if(splitAces){h.status='stood'; hands.value[1].status='stood'; advanceHand()}
    else {
      for(const hand of hands.value) if(evaluateHand(hand.cards).total===21) hand.status='stood'
      if(h.status!=='active') advanceHand()
    }
  }
  function redraw() {
    if(!canRedraw.value) return
    redraws.value--; activeHand.value.cards.pop(); activeHand.value.naturalEligible=false
    drawTo(activeHand.value); evaluateActive()
  }
  function finishDealer() {
    later(()=>{
      if(phase.value!=='dealer') return
      const value=evaluateHand(dealerHand.value); const dealer=currentDealer.value
      const needsPlay=!value.natural && hands.value.some(h=>h.status!=='bust' && h.status!=='blackjack')
      if(!dealerRevealed.value){dealerRevealed.value=true; playSound('card-flip',preferences.volume)}
      if(needsPlay && !value.bust && deck.value.length && (value.total<dealer.threshold || (dealer.hitSoft17 && value.total===17 && value.soft))){
        drawDealer(false); finishDealer()
      } else settle()
    },preferences.animations?350:25)
  }
  function settle() {
    if(phase.value!=='dealer') return
    const stake=hands.value.reduce((sum,h)=>sum+h.wager,0)
    for(const h of hands.value){
      const result=resolveHand(h,dealerHand.value,upgrades.value[0].bought,upgrades.value[1].bought,boost.value==='challenge'?1.5:1,boost.value==='guard'?.25:0)
      Object.assign(h,result)
    }
    const returned=roundCash(hands.value.reduce((sum,h)=>sum+(h.returned??0),0))
    chips.value=returned
    const winCount=hands.value.filter(h=>h.result==='win'||h.result==='blackjack').length
    const net=roundCash(returned-stake)
    let bounty=0
    if(currentDealer.value.boss && net>0){bounty=currentDealer.value.bounty;money.value+=bounty;statistics.value.bossWins++}
    statistics.value.rounds++; runRounds.value++
    const roundWon=winCount>0&&net>0
    const roundLost=hands.value.every(h=>h.result==='lose')||net<0
    if(roundWon){statistics.value.wins++;statistics.value.streak++;statistics.value.bestStreak=Math.max(statistics.value.bestStreak,statistics.value.streak)}
    else if(roundLost){statistics.value.losses++;statistics.value.streak=0}
    else {statistics.value.pushes++;statistics.value.streak=0}
    statistics.value.blackjacks+=hands.value.filter(h=>h.naturalEligible&&!h.fromSplit&&evaluateHand(h.cards).natural).length
    if(hands.value.length===2&&winCount===2)statistics.value.splitWins++
    const interest=getInterest(money.value,upgrades.value[2].bought)
    money.value=roundCash(money.value+interest)
    statistics.value.bestBankroll=Math.max(statistics.value.bestBankroll,bankroll.value)
    history.value.unshift({id:statistics.value.rounds,round:roundNumber.value,dealer:currentDealer.value.name,dealerTotal:dealerValue.value,
      hands:hands.value.map(h=>({total:evaluateHand(h.cards).total,wager:h.wager,result:h.result!,returned:h.returned!})),net:roundCash(net+bounty+interest)})
    history.value=history.value.slice(0,100)
    boost.value=null
    if(runRounds.value%3===0){const options=Object.keys(events) as EventId[];offer.value=options[Math.floor(Math.random()*options.length)]}
    phase.value='ending'
    const title=hands.value.some(h=>h.result==='blackjack')?'Blackjack!':roundWon?'You win!':roundLost?'Dealer wins':'Push'
    say(title+(bounty?' · Boss bounty +$'+bounty:''))
    saveRun()
    hideOptions(); later(finishRound,preferences.animations?2300:900)
  }
  function finishRound() {
    gameTransition.value='0.3s';gameExpanded.value=false
    later(()=>{gameVisible.value=false},motion(300))
    later(()=>{
      rescue()
      if(bankroll.value>0 || offer.value==='gift'){phase.value='choices';roundChoicesVisible.value=true}
      else showBets()
    },motion(500))
  }

  return {
    money,chips,bankroll,upgrades,hands,activeHandIndex,playerHand,dealerHand,playerValue,dealerValue,
    menuVisible,menuFading,started,betsVisible,shopVisible,gameVisible,gameExpanded,gameTransition,optionsVisible,optionsExpanded,
    roundChoicesVisible,dealerRevealed,dealDelays,dealing,roundId,message,messageVisible,alertTarget,phase,savedRun,statistics,
    history,lastRecord,runRounds,roundNumber,lives,redraws,lastBet,offer,event,boost,nextDealer,currentDealer,minBet,unlocked,
    canAct,canDouble,canSplit,canRedraw,canDeal,
    start,resume,returnToMenu,makeBets,buyChips,sellChips,allChips,allIn,toggleShop,buyUpgrade,chooseEvent,
    done,newRound,repeatBet,hit,stand,doubleDown,split,redraw,
  }
})
