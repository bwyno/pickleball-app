/**
 * Balanced rotation matchmaking strategy.
 * Combines fair rotation with skill balancing.
 * @module features/matchmaking/strategies/BalancedRotationStrategy
 */

import { MatchmakingStrategy } from '../engine/MatchmakingStrategy'
import type { MatchmakingContext, ProposedMatch } from '@/shared/types'

/**
 * Balanced rotation — optimal blend of fairness and skill balance.
 */
export class BalancedRotationStrategy extends MatchmakingStrategy {
  readonly name = 'Balanced Rotation'
  readonly slug = 'balanced_rotation'

  /**
   * Generate a balanced rotation match.
   * @param context - Matchmaking context
   * @returns Balanced match or null
   */
  generateMatch(context: MatchmakingContext): ProposedMatch | null {
    const eligible = this.getEligiblePlayers(
      context.players,
      context.excludePlayerIds,
    )

    if (eligible.length < 4) return null

    const fixedTeams = this.buildFixedTeams(eligible)
    if (fixedTeams.length >= 2) {
      const score = this.scoreMatch(fixedTeams[0], fixedTeams[1], context.players)
      return {
        courtNumber: context.courtNumber,
        team1: fixedTeams[0],
        team2: fixedTeams[1],
        score,
        reasoning: 'Fixed pairs balanced rotation',
      }
    }

    const sorted = [...eligible].sort((a, b) => {
      const fairnessA = a.gamesPlayed * 1000 - a.totalWaitingTimeMs
      const fairnessB = b.gamesPlayed * 1000 - b.totalWaitingTimeMs
      return fairnessA - fairnessB
    })

    const topCandidates = sorted.slice(0, Math.min(8, sorted.length))
    const playerIds = topCandidates.map((p) => p.playerId)

    let bestMatch: ProposedMatch | null = null
    let bestScore = Infinity

    const combinations = this.getCombinations(playerIds, 4)
    for (const combo of combinations) {
      const pairings = this.getAllPairings(combo)
      for (const [team1, team2] of pairings) {
        const score = this.scoreMatch(team1, team2, context.players)
        if (score < bestScore) {
          bestScore = score
          bestMatch = {
            courtNumber: context.courtNumber,
            team1,
            team2,
            score,
            reasoning: 'Balanced rotation match',
          }
        }
      }
    }

    return bestMatch
  }

  /**
   * Get combinations of size n from array.
   */
  private getCombinations(arr: string[], n: number): string[][] {
    const results: string[][] = []
    const max = 30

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
