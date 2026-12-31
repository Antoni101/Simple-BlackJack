const suits = [
  { name: 'Hearts', symbol: '♥', color: 'red' },
  { name: 'Diamonds', symbol: '♦', color: 'red' },
  { name: 'Clubs', symbol: '♣', color: 'black' },
  { name: 'Spades', symbol: '♠', color: 'black' },
] as const

export interface Card {
  id: string
  rank: string | number
  suit: (typeof suits)[number]['name']
  value: number
  symbol: string
  color: 'red' | 'black'
  facedown: boolean
}

export interface Upgrade {
  price: number
  desc: string
  bought: number
}

export function createUpgrades(): Upgrade[] {
  return [
    { price: 250, desc: 'Lose 10% less Chips.', bought: 0 },
    { price: 750, desc: 'Winning profit multiplied by 1.5× per level.', bought: 0 },
    { price: 2000, desc: 'Gain Interest every round (+10%)', bought: 0 },
    { price: 200, desc: 'One rescue when your bankroll reaches zero.', bought: 0 },
    { price: 125, desc: 'Replace the last card of your active hand once.', bought: 0 },
  ]
}

export function createDeck(random = Math.random): Card[] {
  const deck: Card[] = suits.flatMap(suit =>
    ['A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'].map(rank => ({
      id: `${rank}-${suit.name}`,
      rank,
      suit: suit.name,
      value: rank === 'A' ? 11 : typeof rank === 'number' ? rank : 10,
      symbol: suit.symbol,
      color: suit.color,
      facedown: false,
    })),
  )
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

export function getValue(hand: Card[]): number {
  return hand.reduce((total, card) => total + card.value, 0)
}

export function toggleAce(card: Card): void {
  if (card.rank === 'A') card.value = card.value === 11 ? 1 : 11
}

export function checkOutcome(player: number, dealer: number): 'win' | 'lose' | 'tie' {
  if (dealer === player) return 'tie'
  if (player === 21 || player > dealer || dealer > 21) return 'win'
  return 'lose'
}

// Preserve the original upgrade multipliers and rounding at the chip balance.
export const getInterest = (money: number, bought: number) => Math.round(money * (0.1 * bought))
export const getLoss = (chips: number, bought: number) => chips - chips * (0.1 * bought)
export const getReward = (chips: number, bought: number) => chips * 2 * (bought > 0 ? 1.5 * bought : 1)

// Moving virtual cash into or out of a bet always conserves the total balance.
export const roundCash = (amount: number) => Math.round(amount * 100) / 100

export function adjustBet(money: number, chips: number, change: number) {
  if (!Number.isFinite(change)) return { money, chips }
  const amount = roundCash(Math.max(-chips, Math.min(money, change)))
  return { money: roundCash(money - amount), chips: roundCash(chips + amount) }
}

export type HandStatus = 'active' | 'stood' | 'bust' | 'blackjack'
export type HandResult = 'win' | 'lose' | 'tie' | 'blackjack'
export interface PlayerHand {
  id: number
  cards: Card[]
  wager: number
  status: HandStatus
  fromSplit: boolean
  doubled: boolean
  naturalEligible: boolean
  result?: HandResult
  returned?: number
}

export function evaluateHand(cards: Card[]) {
  let total = cards.reduce((sum, c) => sum + (c.rank === 'A' ? 11 : typeof c.rank === 'number' ? c.rank : 10), 0)
  let highAces = cards.filter(c => c.rank === 'A').length
  while (total > 21 && highAces > 0) { total -= 10; highAces-- }
  return { total, soft: highAces > 0, bust: total > 21, natural: cards.length === 2 && total === 21 }
}

export function resolveHand(hand: PlayerHand, dealer: Card[], protection: number, multiplier: number, bonus = 1, guard = 0) {
  const player = evaluateHand(hand.cards)
  const house = evaluateHand(dealer)
  const natural = hand.naturalEligible && !hand.fromSplit && player.natural
  let result: HandResult
  if (player.bust) result = 'lose'
  else if (house.natural) result = natural ? 'tie' : 'lose'
  else if (natural) result = 'blackjack'
  else if (house.bust || player.total > house.total) result = 'win'
  else if (player.total === house.total) result = 'tie'
  else result = 'lose'
  const profitMultiplier = multiplier > 0 ? 1.5 * multiplier : 1
  const returned = result === 'tie' ? hand.wager
    : result === 'lose' ? hand.wager * Math.min(1, Math.max(0, protection * .1 + guard))
    : hand.wager * (1 + (result === 'blackjack' ? 1.5 : 1) * profitMultiplier * bonus)
  return { result, returned: roundCash(returned) }
}
