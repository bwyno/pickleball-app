/**
 * Schedule difficulty calculation utilities.
 * @module shared/utils/difficulty
 */

import type { DifficultyLevel, SessionPlayer, SkillGroup } from '@/shared/types'
import { SKILL_WEIGHTS } from '@/shared/types'

/**
 * Compute schedule difficulty score for a player after a match.
 * Higher score = harder schedule.
 * @param player - Session player
 * @param opponentAvgSkill - Average skill weight of opponents faced
 * @param consecutiveMatches - Number of consecutive matches played
 * @param courtUsageRatio - Player's court time vs session average (0-1+)
 * @returns Difficulty score (0-100)
 */
export function computeDifficultyScore(
  player: SessionPlayer,
  opponentAvgSkill: number,
  consecutiveMatches: number,
  courtUsageRatio: number,
): number {
  const playerSkill = SKILL_WEIGHTS[player.skillGroup]
  const skillChallenge = Math.max(0, opponentAvgSkill - playerSkill) * 15
  const consecutivePenalty = Math.max(0, consecutiveMatches - 1) * 10
  const waitingPenalty = Math.min(player.totalWaitingTimeMs / 60000, 30)
  const courtBonus = courtUsageRatio < 0.8 ? (0.8 - courtUsageRatio) * 20 : 0

  return Math.min(100, Math.round(skillChallenge + consecutivePenalty + waitingPenalty + courtBonus))
}

/**
 * Classify difficulty score into a level.
 * @param score - Difficulty score (0-100)
 * @returns Difficulty level label
 */
export function classifyDifficulty(score: number): DifficultyLevel {
  if (score < 30) return 'easy'
  if (score < 60) return 'balanced'
  return 'hard'
}

/**
 * Get display label for difficulty level.
 * @param level - Difficulty level
 * @returns Human-readable label
 */
export function getDifficultyLabel(level: DifficultyLevel): string {
  const labels: Record<DifficultyLevel, string> = {
    easy: 'Easy',
    balanced: 'Balanced',
    hard: 'Hard',
  }
  return labels[level]
}

/**
 * Calculate average opponent skill for a match.
 * @param opponentSkillGroups - Skill groups of opponents
 * @returns Average skill weight
 */
export function averageOpponentSkill(opponentSkillGroups: SkillGroup[]): number {
  if (opponentSkillGroups.length === 0) return 0
  const total = opponentSkillGroups.reduce((sum, sg) => sum + SKILL_WEIGHTS[sg], 0)
  return total / opponentSkillGroups.length
}
