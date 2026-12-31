import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createDeck, createUpgrades, getValue, toggleAce, checkOutcome, getInterest, getLoss, getReward } from '../src/game.ts'

test('standard deck has 52 unique cards and four aces', () => {
  const deck = createDeck(() => 0.5)
  assert.equal(deck.length, 52)
  assert.equal(new Set(deck.map(card => card.id)).size, 52)
  assert.equal(deck.filter(card => card.rank === 'A' && card.value === 11).length, 4)
  assert.equal(deck.filter(card => ['J', 'Q', 'K'].includes(String(card.rank)) && card.value === 10).length, 12)
})

test('clicking an ace changes the hand total between 1 and 11', () => {
  const deck = createDeck()
  const ace = deck.find(card => card.rank === 'A')!
  const ten = deck.find(card => card.rank === 10)!
  assert.equal(getValue([ace, ten]), 21)
  toggleAce(ace)
  assert.equal(getValue([ace, ten]), 11)
  toggleAce(ace)
  assert.equal(getValue([ace, ten]), 21)
})

test('round outcomes match the original game', () => {
  assert.equal(checkOutcome(18, 18), 'tie')
  assert.equal(checkOutcome(21, 20), 'win')
  assert.equal(checkOutcome(19, 18), 'win')
  assert.equal(checkOutcome(17, 22), 'win')
  assert.equal(checkOutcome(17, 20), 'lose')
})

test('starting prices and rewards retain the original upgrade formulas', () => {
  assert.deepEqual(createUpgrades().map(upgrade => upgrade.price), [250, 750, 2000])
  assert.equal(getReward(50, 0), 100)
  assert.equal(getReward(50, 1), 150)
  assert.equal(getReward(50, 2), 300)
  assert.equal(getLoss(50, 1), 45)
  assert.equal(getLoss(50, 2), 40)
  assert.equal(getInterest(500, 1), 50)
  assert.equal(getInterest(500, 2), 100)
})

test('bet transfers conserve the bankroll and clamp to available funds', async () => {
  const { adjustBet } = await import('../src/game.ts')
  assert.deepEqual(adjustBet(500, 0, 50), { money: 450, chips: 50 })
  assert.deepEqual(adjustBet(450, 50, -100), { money: 500, chips: 0 })
  assert.deepEqual(adjustBet(15.25, 20, 50), { money: 0, chips: 35.25 })
  assert.deepEqual(adjustBet(0, 35.25, -35.25), { money: 35.25, chips: 0 })
})
