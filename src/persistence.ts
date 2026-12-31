import type { Card, Upgrade } from './game.ts'

export type SavedPhase = 'betting' | 'playing' | 'dealer' | 'ending' | 'choices'
export type Theme = 'purple' | 'felt' | 'midnight'

export interface SavedRun {
  version: 1
  money: number
  chips: number
  upgrades: Upgrade[]
  deck: Card[]
  playerHand: Card[]
  dealerHand: Card[]
  dealerRevealed: boolean
  phase: SavedPhase
}

export interface Statistics {
  rounds: number
  wins: number
  losses: number
  pushes: number
  bestBankroll: number
}

export interface Preferences {
  volume: number
  animations: boolean
  theme: Theme
}

export const keys = {
  run: 'abblackjack.run.v1',
  stats: 'abblackjack.stats.v1',
  preferences: 'abblackjack.preferences.v1',
}

export const defaultStats = (): Statistics => ({
  rounds: 0, wins: 0, losses: 0, pushes: 0, bestBankroll: 0,
})

export const defaultPreferences = (): Preferences => ({
  volume: 35, animations: true, theme: 'purple',
})

export function readLocal<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch {
    return fallback
  }
}

export function writeLocal<T>(key: string, value: T) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // The game still works when the browser blocks local storage.
  }
}

export function isSavedRun(value: unknown): value is SavedRun {
  if (!value || typeof value !== 'object') return false
  const run = value as SavedRun
  return run.version === 1 &&
    Number.isFinite(run.money) && run.money >= 0 &&
    Number.isFinite(run.chips) && run.chips >= 0 &&
    ['betting', 'playing', 'dealer', 'ending', 'choices'].includes(run.phase) &&
    typeof run.dealerRevealed === 'boolean' &&
    Array.isArray(run.upgrades) && run.upgrades.length === 3 &&
    run.upgrades.every(u => u && Number.isFinite(u.price) && u.price > 0 && Number.isInteger(u.bought) && u.bought >= 0 && typeof u.desc === 'string') &&
    [run.deck, run.playerHand, run.dealerHand].every(hand => Array.isArray(hand) && hand.every(card =>
      card && typeof card.id === 'string' && Number.isFinite(card.value) && typeof card.facedown === 'boolean'))
}
