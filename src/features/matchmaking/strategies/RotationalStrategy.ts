/**
 * Rotational matchmaking strategy.
 * Prioritizes equal play time and court rotation over skill matching.
 * @module features/matchmaking/strategies/RotationalStrategy
 */

import { MatchmakingStrategy } from '../engine/MatchmakingStrategy'
import type { MatchmakingContext, ProposedMatch } from '@/shared/types'

/**
 * Rotational strategy — players rotate through courts with minimal repetition.
 */
export class RotationalStrategy extends MatchmakingStrategy {
  readonly name = 'Rotational'
  readonly slug = 'rotational'

  /**
   * Generate a rotation-focused match.
   * @param context - Matchmaking context
   * @returns Best rotational match or null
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
          partner: 3,
          opponent: 3,
          waiting: 2,
          games: 3,
        }),
        reasoning: 'Fixed pair rotation',
      }
    }

    const sorted = [...eligible].sort((a, b) => {
      const gameDiff = a.gamesPlayed - b.gamesPlayed
      if (gameDiff !== 0) return gameDiff
      return b.totalWaitingTimeMs - a.totalWaitingTimeMs
    })

    const selected = this.selectFourPlayers(sorted)
    if (!selected) return null

    return this.findBestPairing(selected, context)
  }

  /**
   * Select 4 players respecting fixed pairs.
   */
  private selectFourPlayers(
    sorted: import('@/shared/types').SessionPlayer[],
  ): string[] | null {
    const used = new Set<string>()
    const selected: string[] = []

    for (const player of sorted) {
      if (selected.length >= 4) break
      if (used.has(player.playerId)) continue

      if (player.fixedPartnerId) {
        const partner = sorted.find((p) => p.playerId === player.fixedPartnerId)
        if (partner && !used.has(partner.playerId) && selected.length <= 2) {
          selected.push(player.playerId, partner.playerId)
          used.add(player.playerId)
          used.add(partner.playerId)
        }
      } else if (selected.length < 4) {
        selected.push(player.playerId)
        used.add(player.playerId)
      }
    }

    return selected.length === 4 ? selected : null
  }

  /**
   * Find optimal pairing among 4 players.
   */
  private findBestPairing(
    playerIds: string[],
    context: MatchmakingContext,
  ): ProposedMatch {
    const pairings = this.getAllPairings(playerIds)
    let best = pairings[0]
    let bestScore = Infinity

    for (const [team1, team2] of pairings) {
      const score = this.scoreMatch(team1, team2, context.players, {
        skill: 1,
        partner: 3,
        opponent: 3,
        waiting: 2,
        games: 3,
      })
      if (score < bestScore) {
        bestScore = score
        best = [team1, team2]
      }
    }

    return {
      courtNumber: context.courtNumber,
      team1: best[0],
      team2: best[1],
      score: bestScore,
      reasoning: 'Rotation-optimized pairing',
    }
  }
}
