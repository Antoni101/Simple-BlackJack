import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { useGameStore } from '../src/stores/game.ts'
import { usePreferencesStore } from '../src/stores/preferences.ts'
import { keys } from '../src/persistence.ts'

const storage = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  },
})

const tick = async (ms = 15) => {
  await new Promise(resolve => setTimeout(resolve, ms))
  await nextTick()
}

test('save, resume, cash out, upgrades and preferences persist across store instances', async () => {
  storage.clear()
  setActivePinia(createPinia())
  const preferences = usePreferencesStore()
  preferences.animations = false
  preferences.theme = 'felt'
  preferences.volume = 0
  const game = useGameStore()
  game.start()
  await tick()
  assert.equal(game.phase, 'betting')
  game.buyChips(50)
  game.buyUpgrade(0)
  assert.equal(game.money, 200)
  assert.equal(game.chips, 50)
  assert.equal(game.upgrades[0].price, 625)
  game.returnToMenu()
  await tick()
  assert.ok(storage.has(keys.run))

  setActivePinia(createPinia())
  const resumed = useGameStore()
  assert.equal(usePreferencesStore().theme, 'felt')
  assert.equal(usePreferencesStore().volume, 0)
  resumed.resume()
  assert.equal(resumed.phase, 'betting')
  assert.equal(resumed.money, 200)
  assert.equal(resumed.chips, 50)
  assert.equal(resumed.upgrades[0].bought, 1)
  resumed.allIn()
  assert.equal(resumed.chips, 250)
  resumed.allChips()
  assert.equal(resumed.money, 250)
  assert.equal(resumed.chips, 0)
  resumed.returnToMenu()
})

test('a dealt round can resume with its same cards and cannot settle twice', async () => {
  storage.clear()
  setActivePinia(createPinia())
  usePreferencesStore().animations = false
  const game = useGameStore()
  game.start()
  await tick()
  game.buyChips(50)
  const random = Math.random
  try {
    Math.random = () => 0.5
    game.done()
  } finally {
    Math.random = random
  }
  assert.equal(game.phase, 'playing')
  const ids = game.playerHand.map(card => card.id)
  game.returnToMenu()
  await tick()
  setActivePinia(createPinia())
  const resumed = useGameStore()
  resumed.resume()
  assert.deepEqual(resumed.playerHand.map(card => card.id), ids)
  resumed.stand()
  resumed.stand()
  await tick(350)
  assert.equal(resumed.statistics.rounds, 1)
  assert.equal(resumed.phase, 'ending')
  resumed.returnToMenu()
  await tick()
  setActivePinia(createPinia())
  const settled = useGameStore()
  settled.resume()
  await tick()
  assert.equal(settled.statistics.rounds, 1)
  settled.returnToMenu()
})

test('initial card animations stagger all four cards and guard against early hits', async () => {
  storage.clear()
  setActivePinia(createPinia())
  const preferences = usePreferencesStore()
  preferences.animations = false
  preferences.volume = 0
  const game = useGameStore()
  game.start()
  await tick()
  preferences.animations = true
  game.buyChips(50)
  const random = Math.random
  try {
    Math.random = () => 0.5
    game.done()
  } finally {
    Math.random = random
  }
  assert.equal(game.dealing, true)
  assert.equal(game.playerHand.length, 2)
  assert.equal(game.dealerHand.length, 2)
  assert.deepEqual(Object.values(game.dealDelays).sort((a, b) => a - b), [0, 120, 240, 360])
  game.hit()
  assert.equal(game.playerHand.length, 2)
  game.returnToMenu()
  game.resume()
  assert.equal(game.dealing, false)
  assert.equal(game.playerHand.length, 2)
  game.returnToMenu()
})

async function fixture(playerRanks:(string|number)[],dealerRanks:(string|number)[],drawRanks:(string|number)[],money=400,round=1) {
  const { createDeck, createUpgrades }=await import('../src/game.ts')
  storage.clear()
  const deck=createDeck()
  const take=(rank:string|number)=>deck.splice(deck.findIndex(c=>c.rank===rank),1)[0]
  const player=playerRanks.map(take)
  const dealer=dealerRanks.map(take)
  dealer[1].facedown=true
  const draw=drawRanks.map(take)
  storage.set(keys.run,JSON.stringify({version:2,money,chips:100,upgrades:createUpgrades(),deck:[...draw,...deck],
    hands:[{id:1,cards:player,wager:100,status:'active',fromSplit:false,doubled:false,naturalEligible:true}],activeHandIndex:0,
    dealerHand:dealer,dealerRevealed:false,phase:'playing',runRounds:round-1,roundNumber:round,lives:0,redraws:1,lastBet:100,offer:null,boost:null}))
  setActivePinia(createPinia())
  usePreferencesStore().animations=false
  usePreferencesStore().volume=0
  const game=useGameStore();game.resume();await tick()
  return game
}

test('double down reserves an extra matching wager and settles only once',async()=>{
  const game=await fixture([5,6],[10,7],[10])
  assert.equal(game.canDouble,true)
  game.doubleDown()
  assert.equal(game.money,300)
  assert.equal(game.hands[0].wager,200)
  assert.equal(game.playerValue,21)
  await tick(90)
  assert.equal(game.phase,'ending')
  assert.equal(game.chips,400)
  assert.equal(game.statistics.rounds,1)
  game.returnToMenu()
})

test('split reserves two wagers; each hand settles independently and survives reload',async()=>{
  const game=await fixture([8,8],[10,7],[10,9])
  assert.equal(game.canSplit,true)
  game.split()
  assert.equal(game.money,300)
  assert.deepEqual(game.hands.map(h=>h.wager),[100,100])
  game.stand()
  assert.equal(game.activeHandIndex,1)
  game.returnToMenu();await tick()
  setActivePinia(createPinia())
  const resumed=useGameStore();resumed.resume()
  assert.equal(resumed.activeHandIndex,1)
  resumed.stand();await tick(90)
  assert.deepEqual(resumed.hands.map(h=>h.result),['win','tie'])
  assert.equal(resumed.chips,300)
  assert.equal(resumed.history[0].hands.length,2)
  resumed.returnToMenu()
})

test('a natural blackjack unlocks cosmetics and a boss victory pays the bounty',async()=>{
  const game=await fixture(['A','K'],[10,7],[],400,5)
  await tick(100)
  assert.equal(game.chips,250)
  assert.equal(game.money,475)
  assert.equal(game.statistics.blackjacks,1)
  assert.equal(game.statistics.bossWins,1)
  assert.equal(game.unlocked.natural,true)
  assert.equal(game.unlocked.boss,true)
  game.returnToMenu()
})

test('redraw tokens replace a card and every third round grants an event choice',async()=>{
  const game=await fixture([10,5],[10,7],[10],400,3)
  game.redraw()
  assert.equal(game.redraws,0)
  assert.equal(game.playerValue,20)
  game.stand();await tick(90)
  assert.ok(game.offer)
  assert.equal(game.runRounds,3)
  game.returnToMenu()
})

test('old saved runs retain balances and original upgrades on migration',async()=>{
  const { migrateRun }=await import('../src/persistence.ts')
  const { createUpgrades }=await import('../src/game.ts')
  const upgrades=createUpgrades().slice(0,3)
  upgrades[0].bought=1; upgrades[0].price=625
  const result=migrateRun({version:1,money:300,chips:50,upgrades,deck:[],playerHand:[],dealerHand:[],dealerRevealed:false,phase:'betting'})
  assert.equal(result?.version,2)
  assert.equal(result?.money,300)
  assert.equal(result?.chips,50)
  assert.equal(result?.upgrades[0].bought,1)
  assert.equal(result?.upgrades.length,5)
})

test('an extra life prevents game over after losing the remaining bankroll',async()=>{
  const game=await fixture([10,8],[10,9],[],0,1)
  game.lives=1
  game.stand()
  await tick(950)
  assert.equal(game.lives,0)
  assert.equal(game.money,150)
  assert.equal(game.phase,'choices')
  game.returnToMenu()
})

test('accepting an event applies its reward exactly once',async()=>{
  const game=await fixture([10,8],[10,7],[],400,3)
  game.stand();await tick(70)
  game.offer='gift'
  await tick(950)
  const before=game.money
  game.chooseEvent(true);game.chooseEvent(true)
  assert.equal(game.money,before+75)
  assert.equal(game.offer,null)
  game.returnToMenu()
})
