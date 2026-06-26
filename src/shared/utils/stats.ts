/**
 * Player statistics update utilities after match completion.
 * @module shared/utils/stats
 */

import type { SessionPlayer, Match, HistoryEntry, SkillGroup } from '@/shared/types'
import { computeDifficultyScore, classifyDifficulty, averageOpponentSkill } from './difficulty'
import { deepClone } from './helpers'

/**
 * Update partner history after a match.
 * @param history - Existing partner history
 * @param partnerId - Partner player ID
 * @returns Updated history array
 */
export function updatePartnerHistory(
  history: HistoryEntry[],
  partnerId: string,
): HistoryEntry[] {
  const updated = deepClone(history)
  const existing = updated.find((h) => h.playerId === partnerId)
  if (existing) {
    existing.count++
    existing.lastPlayedAt = new Date().toISOString()
  } else {
    updated.push({ playerId: partnerId, count: 1, lastPlayedAt: new Date().toISOString() })
  }
  return updated
}

/**
 * Update opponent history after a match.
 * @param history - Existing opponent history
 * @param opponentIds - Opponent player IDs
 * @returns Updated history array
 */
export function updateOpponentHistory(
  history: HistoryEntry[],
  opponentIds: string[],
): HistoryEntry[] {
  let updated = deepClone(history)
  for (const oppId of opponentIds) {
    const existing = updated.find((h) => h.playerId === oppId)
    if (existing) {
      existing.count++
      existing.lastPlayedAt = new Date().toISOString()
    } else {
      updated.push({ playerId: oppId, count: 1, lastPlayedAt: new Date().toISOString() })
    }
  }
  return updated
}

/**
 * Apply match results to all participating players.
 * @param players - All session players
 * @param match - Completed match
 * @param matchDurationMs - Duration the match was played
 * @returns Updated session players
 */
export function applyMatchResults(
  players: SessionPlayer[],
  match: Match,
  matchDurationMs: number,
): SessionPlayer[] {
  const updated = deepClone(players)
  const playerMap = new Map(updated.map((p) => [p.playerId, p]))
  const allPlayingIds = [
    ...match.team1.playerIds,
    ...match.team2.playerIds,
  ]

  const avgCourtTime =
    updated.reduce((sum, p) => sum + p.courtTimeMs, 0) / Math.max(updated.length, 1)

  for (const playerId of allPlayingIds) {
    const player = playerMap.get(playerId)
    if (!player) continue

    const isTeam1 = match.team1.playerIds.includes(playerId as string & typeof playerId)
    const isWinner =
      (isTeam1 && match.winningTeam === 1) || (!isTeam1 && match.winningTeam === 2)

    const partnerId = isTeam1
      ? match.team1.playerIds.find((id) => id !== playerId)!
      : match.team2.playerIds.find((id) => id !== playerId)!

    const opponentIds = isTeam1
      ? [...match.team2.playerIds]
      : [...match.team1.playerIds]

    const opponentSkills = opponentIds
      .map((id) => playerMap.get(id)?.skillGroup)
      .filter((sg): sg is SkillGroup => sg !== undefined)

    player.gamesPlayed++
    if (isWinner) {
      player.wins++
      player.currentStreak = player.currentStreak >= 0 ? player.currentStreak + 1 : 1
    } else {
      player.losses++
      player.currentStreak = player.currentStreak <= 0 ? player.currentStreak - 1 : -1
    }

    player.courtTimeMs += matchDurationMs
    player.partnerHistory = updatePartnerHistory(player.partnerHistory, partnerId)
    player.opponentHistory = updateOpponentHistory(player.opponentHistory, opponentIds)
    player.lastMatchEndedAt = new Date().toISOString()

    const courtRatio = avgCourtTime > 0 ? player.courtTimeMs / avgCourtTime : 1
    const consecutive = player.currentStreak > 0 ? player.currentStreak : 0
    player.scheduleDifficulty = computeDifficultyScore(
      player,
      averageOpponentSkill(opponentSkills),
      consecutive,
      courtRatio,
    )
    player.difficultyLevel = classifyDifficulty(player.scheduleDifficulty)
  }

  for (const player of updated) {
    if (!allPlayingIds.includes(player.playerId)) {
      player.totalWaitingTimeMs += matchDurationMs
    }
  }

  return updated
}
