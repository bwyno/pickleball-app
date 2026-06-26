/**
 * Competitive matchmaking strategy.
 * Creates challenging matches with skill spread for growth.
 * @module features/matchmaking/strategies/CompetitiveStrategy
 */

import { MatchmakingStrategy } from '../engine/MatchmakingStrategy'
import type { MatchmakingContext, ProposedMatch } from '@/shared/types'
import { SKILL_WEIGHTS } from '@/shared/types'

/**
 * Competitive strategy — slightly uneven matches to challenge players.
 */
export class CompetitiveStrategy extends MatchmakingStrategy {
  readonly name = 'Competitive'
  readonly slug = 'competitive'

  /**
   * Generate a competitive match with moderate skill spread.
   * @param context - Matchmaking context
   * @returns Competitive match or null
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
          skill: 2,
          partner: 2,
          opponent: 2,
          waiting: 2,
          games: 2,
        }),
        reasoning: 'Competitive fixed pairs',
      }
    }

    const sorted = [...eligible].sort(
      (a, b) => SKILL_WEIGHTS[b.skillGroup] - SKILL_WEIGHTS[a.skillGroup],
    )

    const combinations = this.getTopCombinations(sorted.map((p) => p.playerId), 4, 15)
    let bestMatch: ProposedMatch | null = null
    let bestScore = Infinity

    for (const combo of combinations) {
      const pairings = this.getAllPairings(combo)
      for (const [team1, team2] of pairings) {
        const skillDiff = this.getSkillBalanceScore(team1, team2, context.players)
        const targetDiff = 0.5
        const competitiveScore =
          Math.abs(skillDiff - targetDiff) * 3 +
          this.getPartnerRepetitionScore(team1, context.players) +
          this.getPartnerRepetitionScore(team2, context.players) +
          this.getOpponentRepetitionScore(team1, team2, context.players) +
          this.getWaitingTimeScore([...team1.playerIds, ...team2.playerIds], context.players)

        if (competitiveScore < bestScore) {
          bestScore = competitiveScore
          bestMatch = {
            courtNumber: context.courtNumber,
            team1,
            team2,
            score: competitiveScore,
            reasoning: 'Competitive skill spread',
          }
        }
      }
    }

    return bestMatch
  }

  /**
   * Get top player combinations prioritizing skill diversity.
   */
  private getTopCombinations(players: string[], n: number, max: number): string[][] {
    const results: string[][] = []

    const combine = (start: number, current: string[]) => {
      if (results.length >= max) return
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
