export type EventId = 'gift' | 'redraw' | 'challenge' | 'guard'
export type Boost = 'challenge' | 'guard' | null
export type CardBack = 'classic' | 'royal' | 'neon' | 'gold'

export const events: Record<EventId, { title: string; description: string }> = {
  gift: { title: 'House gift', description: 'The house offers you $75 in virtual cash.' },
  redraw: { title: 'Second chance', description: 'Receive one free card redraw token.' },
  challenge: { title: 'High-stakes challenge', description: 'Double the next round’s minimum bet for 50% extra winning profit.' },
  guard: { title: 'Safety net', description: 'Recover an extra 25% of any lost wager next round.' },
}

export function dealerForRound(round: number) {
  const stage = Math.floor((Math.max(1, round) - 1) / 5) + 1
  const boss = round % 5 === 0
  return {
    stage, boss,
    name: boss ? (stage % 2 ? 'The Velvet Ace' : 'The Iron King') : 'House Dealer',
    threshold: boss && stage % 2 === 0 ? 18 : 17,
    hitSoft17: boss && stage % 2 === 1,
    bounty: boss ? stage * 75 : 0,
    rule: boss ? (stage % 2 ? 'Hits on soft 17' : 'Draws until 18') : 'Stands on 17',
  }
}

export function minimumBet(round: number, bankroll: number, boost: Boost) {
  const wealthTier = Math.floor(Math.max(0, bankroll - 500) / 1000)
  const base = 10 + (dealerForRound(round).stage - 1 + wealthTier) * 10
  return Math.min(bankroll, base * (boost === 'challenge' ? 2 : 1))
}

export const achievements = [
  { id: 'first-win', name: 'First hand', description: 'Win your first round.', reward: 'Royal card back' },
  { id: 'natural', name: 'Perfect 21', description: 'Get a natural blackjack.', reward: 'Ruby table' },
  { id: 'boss', name: 'House breaker', description: 'Defeat a dealer boss.', reward: 'Gold card back' },
  { id: 'ten', name: 'Veteran', description: 'Finish 10 rounds.', reward: 'Neon card back' },
  { id: 'bankroll', name: 'High roller', description: 'Reach a $1,500 bankroll.', reward: 'Gold table' },
  { id: 'streak', name: 'Hot streak', description: 'Win 3 rounds in a row.', reward: 'Achievement' },
  { id: 'split', name: 'Double trouble', description: 'Win both hands after a split.', reward: 'Achievement' },
] as const
