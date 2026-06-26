/**
 * Unit tests for difficulty calculation utilities.
 * @module tests/difficulty.test
 */

import { describe, it, expect } from 'vitest'
import {
  computeDifficultyScore,
  classifyDifficulty,
  getDifficultyLabel,
  averageOpponentSkill,
} from '@/shared/utils/difficulty'
import type { SessionPlayer } from '@/shared/types'

function createPlayer(overrides: Partial<SessionPlayer> = {}): SessionPlayer {
  return {
    id: 'sp-1',
    sessionId: 'session-1',
    playerId: 'player-1',
    name: 'Test Player',
    skillGroup: 'intermediate',
    checkInStatus: 'checked_in',
    gamesPlayed: 3,
    wins: 2,
    losses: 1,
    totalWaitingTimeMs: 300000,
    courtTimeMs: 1800000,
    scheduleDifficulty: 0,
    difficultyLevel: 'balanced',
    partnerHistory: [],
    opponentHistory: [],
    currentStreak: 1,
    ...overrides,
  }
}

describe('computeDifficultyScore', () => {
  it('should return low score for easy schedule', () => {
    const player = createPlayer({ skillGroup: 'advanced' })
    const score = computeDifficultyScore(player, 1, 0, 1.0)
    expect(score).toBeLessThan(30)
  })

  it('should return high score for hard schedule', () => {
    const player = createPlayer({ skillGroup: 'beginner', totalWaitingTimeMs: 1800000 })
    const score = computeDifficultyScore(player, 3, 3, 0.3)
    expect(score).toBeGreaterThan(30)
  })

  it('should cap score at 100', () => {
    const player = createPlayer({
      skillGroup: 'beginner',
      totalWaitingTimeMs: 99999999,
    })
    const score = computeDifficultyScore(player, 3, 10, 0)
    expect(score).toBeLessThanOrEqual(100)
  })
})

describe('classifyDifficulty', () => {
  it('should classify easy', () => {
    expect(classifyDifficulty(15)).toBe('easy')
  })

  it('should classify balanced', () => {
    expect(classifyDifficulty(45)).toBe('balanced')
  })

  it('should classify hard', () => {
    expect(classifyDifficulty(75)).toBe('hard')
  })
})

describe('getDifficultyLabel', () => {
  it('should return human-readable labels', () => {
    expect(getDifficultyLabel('easy')).toBe('Easy')
    expect(getDifficultyLabel('balanced')).toBe('Balanced')
    expect(getDifficultyLabel('hard')).toBe('Hard')
  })
})

describe('averageOpponentSkill', () => {
  it('should calculate average skill weight', () => {
    const avg = averageOpponentSkill(['beginner', 'advanced'])
    expect(avg).toBe(3)
  })

  it('should return 0 for empty array', () => {
    expect(averageOpponentSkill([])).toBe(0)
  })
})
