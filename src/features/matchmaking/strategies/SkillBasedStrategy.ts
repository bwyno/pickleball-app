/**
 * Skill-based matchmaking strategy.
 * Prioritizes balanced teams by skill level.
 * @module features/matchmaking/strategies/SkillBasedStrategy
 */

import { MatchmakingStrategy } from '../engine/MatchmakingStrategy'
import type { MatchmakingContext, ProposedMatch } from '@/shared/types'

/**
 * Skill-based strategy — creates evenly matched teams by skill.
 */
export class SkillBasedStrategy extends MatchmakingStrategy {
  readonly name = 'Skill Based'
  readonly slug = 'skill_based'

  /**
   * Generate a skill-balanced match.
   * @param context - Matchmaking context
   * @returns Skill-balanced match or null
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
          skill: 5,
          partner: 1,
          opponent: 1,
          waiting: 1,
          games: 2,
        }),
        reasoning: 'Fixed pairs with skill balance',
      }
    }

    const combinations = this.getPlayerCombinations(eligible.map((p) => p.playerId), 4)
    let bestMatch: ProposedMatch | null = null
    let bestScore = Infinity

    for (const combo of combinations) {
      const pairings = this.getAllPairings(combo)
      for (const [team1, team2] of pairings) {
        const score = this.scoreMatch(team1, team2, context.players, {
          skill: 5,
          partner: 1,
          opponent: 1,
          waiting: 1,
          games: 2,
        })
        if (score < bestScore) {
          bestScore = score
          bestMatch = {
            courtNumber: context.courtNumber,
            team1,
            team2,
            score,
            reasoning: 'Skill-balanced teams',
          }
        }
      }
    }

    return bestMatch
  }

  /**
   * Get combinations of n players from a pool.
   * Limited to first 20 combinations for performance.
   */
  private getPlayerCombinations(players: string[], n: number): string[][] {
    const results: string[][] = []
    const maxResults = 20

    const combine = (start: number, current: string[]) => {
      if (results.length >= maxResults) return
      if (current.length === n) {
        results.push([...current])
        return
      }
      for (let i = start; i < players.length; i++) {
        current.push(players[i])
        combine(i + 1, current)
        current.pop()
      }
    }

    combine(0, [])
    return results
  }
}
