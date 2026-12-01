import { describe, expect, it } from 'vitest'
import { calculateStats } from './stats'

describe('calculateStats', () => {
  it('returns zeros with no rows', () => {
    expect(calculateStats([])).toEqual({ played: 0, won: 0, lost: 0, winRate: 0 })
  })

  it('counts each won challenge once and every loss', () => {
    const stats = calculateStats([
      { games_played: 4, losses: 3, has_won: true },
      { games_played: 1, losses: 1, has_won: false },
    ])
    expect(stats).toEqual({ played: 5, won: 1, lost: 4, winRate: 20 })
  })
})
