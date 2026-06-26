/**
 * Random matchmaking strategy.
 * Randomly assigns players with basic fairness constraints.
 * @module features/matchmaking/strategies/RandomStrategy
 */

import { MatchmakingStrategy } from '../engine/MatchmakingStrategy'
import type { MatchmakingContext, ProposedMatch } from '@/shared/types'

/**
 * Random strategy — random pairings with waiting time priority.
 */
export class RandomStrategy extends MatchmakingStrategy {
  readonly name = 'Random'
  readonly slug = 'random'

  /**
   * Generate a random match with fairness bias.
   * @param context - Matchmaking context
   * @returns Random match or null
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
        score: 0,
        reasoning: 'Random with fixed pairs',
      }
    }

    const sorted = [...eligible].sort((a, b) => b.totalWaitingTimeMs - a.totalWaitingTimeMs)
    const pool = sorted.slice(0, Math.min(6, sorted.length))

    for (let attempt = 0; attempt < 10; attempt++) {
      const shuffled = this.shuffle([...pool])
      const selected = shuffled.slice(0, 4)
      const pairings = this.getAllPairings(selected.map((p) => p.playerId))
      const randomPairing = pairings[Math.floor(Math.random() * pairings.length)]

      const repetitionScore =
        this.getPartnerRepetitionScore(randomPairing[0], context.players) +
        this.getPartnerRepetitionScore(randomPairing[1], context.players)

      if (repetitionScore === 0 || attempt === 9) {
        return {
          courtNumber: context.courtNumber,
          team1: randomPairing[0],
          team2: randomPairing[1],
          score: repetitionScore,
          reasoning: 'Random assignment',
        }
      }
    }

    return null
  }

  /**
   * Fisher-Yates shuffle.
   */
  private shuffle<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[array[i], array[j]] = [array[j], array[i]]
    }
    return array
  }
}
