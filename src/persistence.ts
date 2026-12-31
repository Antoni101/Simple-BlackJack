import { createUpgrades, type Card, type Upgrade, type PlayerHand, type HandResult } from './game.ts'
import type { Boost, EventId, CardBack } from './progression.ts'

export type SavedPhase = 'betting' | 'playing' | 'dealer' | 'ending' | 'choices'
export type Theme = 'purple' | 'felt' | 'midnight' | 'ruby' | 'gold'

export interface RoundRecord {
  id: number
  round: number
  dealer: string
  dealerTotal: number
  hands: { total: number; wager: number; result: HandResult; returned: number }[]
  net: number
}

export interface SavedRun {
  version: 2
  money: number
  chips: number
  upgrades: Upgrade[]
  deck: Card[]
  hands: PlayerHand[]
  activeHandIndex: number
  dealerHand: Card[]
  dealerRevealed: boolean
  phase: SavedPhase
  runRounds: number
  roundNumber: number
  lives: number
  redraws: number
  lastBet: number
  offer: EventId | null
  boost: Boost
}

export interface Statistics {
  rounds: number
  wins: number
  losses: number
  pushes: number
  bestBankroll: number
  blackjacks: number
  bossWins: number
  streak: number
  bestStreak: number
  splitWins: number
}

export interface Preferences {
  volume: number
  animations: boolean
  theme: Theme
  cardBack: CardBack
}

export const keys = {
  run: 'abblackjack.run.v1',
  stats: 'abblackjack.stats.v1',
  preferences: 'abblackjack.preferences.v1',
  history: 'abblackjack.history.v1',
}

export const defaultStats = (): Statistics => ({
  rounds: 0, wins: 0, losses: 0, pushes: 0, bestBankroll: 0,
  blackjacks: 0, bossWins: 0, streak: 0, bestStreak: 0, splitWins: 0,
})

export const defaultPreferences = (): Preferences => ({
  volume: 35, animations: true, theme: 'purple', cardBack: 'classic',
})

export function readLocal<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch { return fallback }
}

export function writeLocal<T>(key: string, value: T) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch { /* Continue without persistent storage. */ }
}

const isCards = (value: unknown): value is Card[] => Array.isArray(value) &&
  value.every(card => card && typeof card.id === 'string' && Number.isFinite(card.value) && typeof card.facedown === 'boolean')

export function migrateRun(value: unknown): SavedRun | null {
  if (!value || typeof value !== 'object') return null
  const run = value as SavedRun & { playerHand?: Card[]; version: number }
  if (![1, 2].includes(run.version) || !Number.isFinite(run.money) || run.money < 0 ||
    !Number.isFinite(run.chips) || run.chips < 0 ||
    !['betting', 'playing', 'dealer', 'ending', 'choices'].includes(run.phase) ||
    !Array.isArray(run.upgrades) || run.upgrades.length < 3 ||
    !run.upgrades.every(u => u && Number.isFinite(u.price) && u.price > 0 && Number.isInteger(u.bought) && u.bought >= 0) ||
    !isCards(run.deck) || !isCards(run.dealerHand)) return null
  const upgrades = createUpgrades().map((upgrade, i) => run.upgrades[i] ? { ...upgrade, price: run.upgrades[i].price, bought: run.upgrades[i].bought } : upgrade)

  if (Number(run.version) === 2) {
    if (!Array.isArray(run.hands) || !run.hands.every(h => h && isCards(h.cards) && Number.isFinite(h.wager) && h.wager >= 0 &&
      ['active','stood','bust','blackjack'].includes(h.status)) ||
      !Number.isInteger(run.activeHandIndex) || run.activeHandIndex < 0 ||
      (run.hands.length > 0 && run.activeHandIndex >= run.hands.length) ||
      ![run.runRounds, run.roundNumber, run.lives, run.redraws, run.lastBet].every(n => Number.isFinite(n) && n >= 0) ||
      (run.offer !== null && !['gift','redraw','challenge','guard'].includes(run.offer)) ||
      ![null,'challenge','guard'].includes(run.boost)) return null
    return { ...run, upgrades }
  }
  if (!isCards(run.playerHand)) return null
  return {
    version: 2, money: run.money, chips: run.chips, upgrades,
    deck: run.deck, dealerHand: run.dealerHand, dealerRevealed: Boolean(run.dealerRevealed),
    hands: run.playerHand.length ? [{ id: 1, cards: run.playerHand, wager: run.chips,
      status: run.phase === 'playing' ? 'active' : 'stood', fromSplit: false, doubled: false, naturalEligible: true }] : [],
    activeHandIndex: 0, phase: run.phase, runRounds: 0, roundNumber: 1, lives: 0, redraws: 0,
    lastBet: run.chips, offer: null, boost: null,
  }
}
