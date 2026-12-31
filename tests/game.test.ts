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

test('legacy ace values remain readable for saved cards', () => {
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
  assert.deepEqual(createUpgrades().map(upgrade => upgrade.price), [250, 750, 2000, 200, 125])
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

test('automatic ace values handle soft totals, multiple aces, and busts', async () => {
  const { evaluateHand } = await import('../src/game.ts')
  const deck = createDeck()
  const card = (rank: string | number, suit = 'Hearts') => deck.find(c => c.rank === rank && c.suit === suit)!
  assert.deepEqual(evaluateHand([card('A'),card('A','Spades'),card(9)]),{total:21,soft:true,bust:false,natural:false})
  assert.equal(evaluateHand([card('A'),card(9),card(5)]).total,15)
  assert.equal(evaluateHand([card('K'),card(9),card(5)]).bust,true)
})

test('standard payouts distinguish natural blackjack, pushes, busts, and split 21', async () => {
  const { resolveHand } = await import('../src/game.ts')
  const deck=createDeck()
  const c=(rank:string|number,suit='Hearts')=>deck.find(x=>x.rank===rank&&x.suit===suit)!
  const hand=(cards:ReturnType<typeof createDeck>,fromSplit=false)=>({id:1,cards,wager:100,status:'stood' as const,fromSplit,doubled:false,naturalEligible:!fromSplit})
  const dealer=[c(10,'Clubs'),c(9,'Clubs')]
  assert.deepEqual(resolveHand(hand([c('A'),c('K')]),dealer,0,0),{result:'blackjack',returned:250})
  assert.deepEqual(resolveHand(hand([c('A'),c('K')],true),dealer,0,0),{result:'win',returned:200})
  assert.deepEqual(resolveHand(hand([c(10),c(9)]),dealer,0,0),{result:'tie',returned:100})
  assert.deepEqual(resolveHand(hand([c(10),c(8),c(5)]),[c(10,'Clubs'),c(9,'Clubs'),c(6,'Clubs')],1,0),{result:'lose',returned:10})
  assert.deepEqual(resolveHand(hand([c('A'),c('K')]),[c('A','Clubs'),c('K','Clubs')],0,0),{result:'tie',returned:100})
  assert.deepEqual(resolveHand(hand([c(10),c(8)]),[c(10,'Clubs'),c(7,'Clubs')],0,1,1.5),{result:'win',returned:325})
})

test('boss modifiers and minimum bets advance with rounds', async () => {
  const { dealerForRound, minimumBet } = await import('../src/progression.ts')
  assert.equal(dealerForRound(5).boss,true)
  assert.equal(dealerForRound(5).hitSoft17,true)
  assert.equal(dealerForRound(10).threshold,18)
  assert.equal(minimumBet(6,500,null),20)
  assert.equal(minimumBet(6,500,'challenge'),40)
  assert.equal(minimumBet(6,1500,null),30)
  assert.equal(minimumBet(6,9,'challenge'),9)
})
