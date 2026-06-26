/**
 * Abstract base class for matchmaking strategies.
 * Each balancing algorithm implements this interface for plug-and-play extensibility.
 * @module features/matchmaking/engine/MatchmakingStrategy
 */

import type {
  MatchmakingContext,
  ProposedMatch,
  SessionPlayer,
  MatchTeam,
} from '@/shared/types'
import { SKILL_WEIGHTS } from '@/shared/types'

/**
 * Abstract matchmaking strategy that all balancing algorithms extend.
 */
export abstract class MatchmakingStrategy {
  /** Human-readable strategy name */
  abstract readonly name: string

  /** Strategy slug identifier */
  abstract readonly slug: string

  /**
   * Generate the best match for the given context.
   * @param context - Current session state and constraints
   * @returns Proposed match or null if insufficient players
   */
  abstract generateMatch(context: MatchmakingContext): ProposedMatch | null

  /**
   * Get eligible players excluding resting and checked-out players.
   * @param players - All session players
   * @param excludeIds - Additional player IDs to exclude
   * @returns Filtered eligible players
   */
  protected getEligiblePlayers(
    players: SessionPlayer[],
    excludeIds: string[] = [],
  ): SessionPlayer[] {
    const excludeSet = new Set(excludeIds)
    return players.filter(
      (p) =>
        p.checkInStatus === 'checked_in' &&
        !excludeSet.has(p.playerId),
    )
  }

  /**
   * Get partner count between two players from history.
   * @param player - Session player with partner history
   * @param partnerId - Partner player ID
   * @returns Number of times partnered
   */
  protected getPartnerCount(player: SessionPlayer, partnerId: string): number {
    const entry = player.partnerHistory.find((h) => h.playerId === partnerId)
    return entry?.count ?? 0
  }

  /**
   * Get opponent count between two players from history.
   * @param player - Session player with opponent history
   * @param opponentId - Opponent player ID
   * @returns Number of times faced as opponent
   */
  protected getOpponentCount(player: SessionPlayer, opponentId: string): number {
    const entry = player.opponentHistory.find((h) => h.playerId === opponentId)
    return entry?.count ?? 0
  }

  /**
   * Calculate average skill weight for a team.
   * @param team - Match team with player IDs
   * @param players - All session players
   * @returns Average skill weight
   */
  protected getTeamSkillAverage(team: MatchTeam, players: SessionPlayer[]): number {
    const playerMap = new Map(players.map((p) => [p.playerId, p]))
    const weights = team.playerIds.map(
      (id) => SKILL_WEIGHTS[playerMap.get(id)?.skillGroup ?? 'beginner'],
    )
    return weights.reduce((a, b) => a + b, 0) / weights.length
  }

  /**
   * Score how balanced two teams are (lower is better).
   * @param team1 - First team
   * @param team2 - Second team
   * @param players - All session players
   * @returns Skill difference score
   */
  protected getSkillBalanceScore(
    team1: MatchTeam,
    team2: MatchTeam,
    players: SessionPlayer[],
  ): number {
    return Math.abs(
      this.getTeamSkillAverage(team1, players) - this.getTeamSkillAverage(team2, players),
    )
  }

  /**
   * Score partner repetition penalty (higher = worse).
   * @param team - Match team
   * @param players - All session players
   * @returns Repetition penalty score
   */
  protected getPartnerRepetitionScore(team: MatchTeam, players: SessionPlayer[]): number {
    const playerMap = new Map(players.map((p) => [p.playerId, p]))
    const [p1, p2] = team.playerIds
    const player1 = playerMap.get(p1)
    if (!player1) return 0
    return this.getPartnerCount(player1, p2) * 10
  }

  /**
   * Score opponent repetition across teams (higher = worse).
   * @param team1 - First team
   * @param team2 - Second team
   * @param players - All session players
   * @returns Opponent repetition penalty
   */
  protected getOpponentRepetitionScore(
    team1: MatchTeam,
    team2: MatchTeam,
    players: SessionPlayer[],
  ): number {
    let score = 0
    const playerMap = new Map(players.map((p) => [p.playerId, p]))

    for (const t1Id of team1.playerIds) {
      const p1 = playerMap.get(t1Id)
      if (!p1) continue
      for (const t2Id of team2.playerIds) {
        score += this.getOpponentCount(p1, t2Id) * 5
      }
    }
    return score
  }

  /**
   * Score waiting time fairness (players waiting longer get priority).
   * Negative score favors players who waited longer.
   * @param playerIds - Player IDs in the match
   * @param players - All session players
   * @returns Waiting time score (lower = better for fairness)
   */
  protected getWaitingTimeScore(playerIds: string[], players: SessionPlayer[]): number {
    const playerMap = new Map(players.map((p) => [p.playerId, p]))
    const waitingTimes = playerIds.map((id) => playerMap.get(id)?.totalWaitingTimeMs ?? 0)
    const avgWaiting = waitingTimes.reduce((a, b) => a + b, 0) / waitingTimes.length
    const maxWaiting = Math.max(...players.map((p) => p.totalWaitingTimeMs), 1)
    return 1 - avgWaiting / maxWaiting
  }

  /**
   * Score games played fairness (fewer games = higher priority).
   * @param playerIds - Player IDs in the match
   * @param players - All session players
   * @returns Games played imbalance score
   */
  protected getGamesPlayedScore(playerIds: string[], players: SessionPlayer[]): number {
    const playerMap = new Map(players.map((p) => [p.playerId, p]))
    const games = playerIds.map((id) => playerMap.get(id)?.gamesPlayed ?? 0)
    return Math.max(...games) - Math.min(...games)
  }

  /**
   * Build teams respecting fixed partner pairings.
   * @param eligible - Eligible players
   * @returns Array of pre-formed teams from fixed pairs
   */
  protected buildFixedTeams(eligible: SessionPlayer[]): MatchTeam[] {
    const teams: MatchTeam[] = []
    const used = new Set<string>()

    for (const player of eligible) {
      if (used.has(player.playerId)) continue
      if (player.fixedPartnerId) {
        const partner = eligible.find((p) => p.playerId === player.fixedPartnerId)
        if (partner && !used.has(partner.playerId)) {
          teams.push({ playerIds: [player.playerId, partner.playerId] })
          used.add(player.playerId)
          used.add(partner.playerId)
        }
      }
    }
    return teams
  }

  /**
   * Generate all possible team pairings from 4 players.
   * @param playerIds - Four player IDs
   * @returns Array of [team1, team2] pairings
   */
  protected getAllPairings(playerIds: string[]): [MatchTeam, MatchTeam][] {
    const [a, b, c, d] = playerIds
    return [
      [{ playerIds: [a, b] }, { playerIds: [c, d] }],
      [{ playerIds: [a, c] }, { playerIds: [b, d] }],
      [{ playerIds: [a, d] }, { playerIds: [b, c] }],
    ]
  }

  /**
   * Comprehensive match quality score (lower is better).
   * @param team1 - First team
   * @param team2 - Second team
   * @param players - All session players
   * @param weights - Optional weight overrides
   * @returns Combined quality score
   */
  protected scoreMatch(
    team1: MatchTeam,
    team2: MatchTeam,
    players: SessionPlayer[],
    weights: {
      skill?: number
      partner?: number
      opponent?: number
      waiting?: number
      games?: number
    } = {},
  ): number {
    const w = {
      skill: weights.skill ?? 3,
      partner: weights.partner ?? 2,
      opponent: weights.opponent ?? 2,
      waiting: weights.waiting ?? 1,
      games: weights.games ?? 1,
    }

    const allIds = [...team1.playerIds, ...team2.playerIds]

    return (
      this.getSkillBalanceScore(team1, team2, players) * w.skill +
      this.getPartnerRepetitionScore(team1, players) * w.partner +
      this.getPartnerRepetitionScore(team2, players) * w.partner +
      this.getOpponentRepetitionScore(team1, team2, players) * w.opponent +
      this.getWaitingTimeScore(allIds, players) * w.waiting +
      this.getGamesPlayedScore(allIds, players) * w.games
    )
  }
}
