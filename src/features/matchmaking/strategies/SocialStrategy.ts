/**
 * Social matchmaking strategy.
 * Maximizes partner variety and social interaction.
 * @module features/matchmaking/strategies/SocialStrategy
 */

import { MatchmakingStrategy } from '../engine/MatchmakingStrategy'
import type { MatchmakingContext, ProposedMatch } from '@/shared/types'

/**
 * Social strategy — prioritizes new partnerships and social mixing.
 */
export class SocialStrategy extends MatchmakingStrategy {
  readonly name = 'Social'
  readonly slug = 'social'

  /**
   * Generate a social-focused match maximizing new interactions.
   * @param context - Matchmaking context
   * @returns Social match or null
   */
  generateMatch(context: MatchmakingContext): ProposedMatch | null {
    const eligible = this.getEligiblePlayers(
      context.players,
      context.excludePlayerIds,
    )

    if (eligible.length < 4) return null

    const fixedTeams = this.buildFixedTeams(eligible)
    if (fixedTeams.length >= 2) {
      return {
        courtNumber: context.courtNumber,
        team1: fixedTeams[0],
        team2: fixedTeams[1],
        score: this.scoreMatch(fixedTeams[0], fixedTeams[1], context.players, {
          skill: 1,
          partner: 4,
          opponent: 4,
          waiting: 2,
          games: 1,
        }),
        reasoning: 'Social fixed pairs',
      }
    }

    const sorted = [...eligible].sort((a, b) => {
      const historyA = a.partnerHistory.length + a.opponentHistory.length
      const historyB = b.partnerHistory.length + b.opponentHistory.length
      return historyA - historyB
    })

    const pool = sorted.slice(0, Math.min(8, sorted.length))
    const combinations = this.getCombinations(pool.map((p) => p.playerId), 4)

    let bestMatch: ProposedMatch | null = null
    let bestScore = Infinity

    for (const combo of combinations) {
      const pairings = this.getAllPairings(combo)
      for (const [team1, team2] of pairings) {
        const score = this.scoreMatch(team1, team2, context.players, {
          skill: 1,
          partner: 4,
          opponent: 4,
          waiting: 2,
          games: 1,
        })
        if (score < bestScore) {
          bestScore = score
          bestMatch = {
            courtNumber: context.courtNumber,
            team1,
            team2,
            score,
            reasoning: 'Social mixing — new partnerships',
          }
        }
      }
    }

    return bestMatch
  }

  /**
   * Get combinations of size n.
   */
  private getCombinations(arr: string[], n: number): string[][] {
    const results: string[][] = []
    const max = 25

    const combine = (start: number, current: string[]) => {
      if (results.length >= max) return
      if (current.length === n) {
        results.push([...current])
        return
      }
      for (let i = start; i < arr.length; i++) {
        current.push(arr[i])
        combine(i + 1, current)
        current.pop()
      }
    }

    combine(0, [])
    return results
  }
}
