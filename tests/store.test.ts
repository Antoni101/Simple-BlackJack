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
