/**
 * Unit tests for match statistics updates.
 * @module tests/stats.test
 */

import { describe, it, expect } from 'vitest'
import { applyMatchResults } from '@/shared/utils/stats'
import type { SessionPlayer, Match } from '@/shared/types'

function createPlayers(): SessionPlayer[] {
  return [
    {
      id: 'sp-1', sessionId: 's-1', playerId: 'p-1', name: 'Alice',
      skillGroup: 'intermediate', checkInStatus: 'checked_in',
      gamesPlayed: 0, wins: 0, losses: 0, totalWaitingTimeMs: 0,
      courtTimeMs: 0, scheduleDifficulty: 0, difficultyLevel: 'balanced',
      partnerHistory: [], opponentHistory: [], currentStreak: 0,
    },
    {
      id: 'sp-2', sessionId: 's-1', playerId: 'p-2', name: 'Bob',
      skillGroup: 'advanced', checkInStatus: 'checked_in',
      gamesPlayed: 0, wins: 0, losses: 0, totalWaitingTimeMs: 0,
      courtTimeMs: 0, scheduleDifficulty: 0, difficultyLevel: 'balanced',
      partnerHistory: [], opponentHistory: [], currentStreak: 0,
    },
    {
      id: 'sp-3', sessionId: 's-1', playerId: 'p-3', name: 'Carol',
      skillGroup: 'beginner', checkInStatus: 'checked_in',
      gamesPlayed: 0, wins: 0, losses: 0, totalWaitingTimeMs: 600000,
      courtTimeMs: 0, scheduleDifficulty: 0, difficultyLevel: 'balanced',
      partnerHistory: [], opponentHistory: [], currentStreak: 0,
    },
    {
      id: 'sp-4', sessionId: 's-1', playerId: 'p-4', name: 'Dave',
      skillGroup: 'intermediate', checkInStatus: 'checked_in',
      gamesPlayed: 0, wins: 0, losses: 0, totalWaitingTimeMs: 600000,
      courtTimeMs: 0, scheduleDifficulty: 0, difficultyLevel: 'balanced',
      partnerHistory: [], opponentHistory: [], currentStreak: 0,
    },
  ]
}

function createMatch(): Match {
  return {
    id: 'm-1',
    sessionId: 's-1',
    courtNumber: 1,
    status: 'in_progress',
    queuePosition: 'current',
    queueOrder: 0,
    team1: { playerIds: ['p-1', 'p-2'] },
    team2: { playerIds: ['p-3', 'p-4'] },
    winningTeam: 1,
    createdAt: new Date().toISOString(),
  }
}

describe('applyMatchResults', () => {
  it('should update wins and losses correctly', () => {
    const players = createPlayers()
    const match = createMatch()
    const updated = applyMatchResults(players, match, 900000)

    const alice = updated.find((p) => p.playerId === 'p-1')!
    const carol = updated.find((p) => p.playerId === 'p-3')!

    expect(alice.wins).toBe(1)
    expect(alice.losses).toBe(0)
    expect(alice.gamesPlayed).toBe(1)
    expect(carol.wins).toBe(0)
    expect(carol.losses).toBe(1)
    expect(carol.gamesPlayed).toBe(1)
  })

  it('should update partner history', () => {
    const players = createPlayers()
    const match = createMatch()
    const updated = applyMatchResults(players, match, 900000)

    const alice = updated.find((p) => p.playerId === 'p-1')!
    expect(alice.partnerHistory).toHaveLength(1)
    expect(alice.partnerHistory[0].playerId).toBe('p-2')
    expect(alice.partnerHistory[0].count).toBe(1)
  })

  it('should update opponent history', () => {
    const players = createPlayers()
    const match = createMatch()
    const updated = applyMatchResults(players, match, 900000)

    const alice = updated.find((p) => p.playerId === 'p-1')!
    expect(alice.opponentHistory.length).toBeGreaterThan(0)
  })

  it('should increment waiting time for non-playing players', () => {
    const players = createPlayers()
    players.push({
      id: 'sp-5', sessionId: 's-1', playerId: 'p-5', name: 'Eve',
      skillGroup: 'beginner', checkInStatus: 'checked_in',
      gamesPlayed: 0, wins: 0, losses: 0, totalWaitingTimeMs: 0,
      courtTimeMs: 0, scheduleDifficulty: 0, difficultyLevel: 'balanced',
      partnerHistory: [], opponentHistory: [], currentStreak: 0,
    })

    const match = createMatch()
    const updated = applyMatchResults(players, match, 900000)
    const eve = updated.find((p) => p.playerId === 'p-5')!
    expect(eve.totalWaitingTimeMs).toBe(900000)
  })

  it('should update court time for playing players', () => {
    const players = createPlayers()
    const match = createMatch()
    const updated = applyMatchResults(players, match, 900000)

    const alice = updated.find((p) => p.playerId === 'p-1')!
    expect(alice.courtTimeMs).toBe(900000)
  })

  it('should update win streak', () => {
    const players = createPlayers()
    const match = createMatch()
    const updated = applyMatchResults(players, match, 900000)

    const alice = updated.find((p) => p.playerId === 'p-1')!
    const carol = updated.find((p) => p.playerId === 'p-3')!
    expect(alice.currentStreak).toBe(1)
    expect(carol.currentStreak).toBe(-1)
  })
})
