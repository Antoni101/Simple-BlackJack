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
    { price: 750, desc: 'Chips won, increased by 1.5x', bought: 0 },
    { price: 2000, desc: 'Gain Interest every round (+10%)', bought: 0 },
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
