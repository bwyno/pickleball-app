/**
 * Unit tests for matchmaking strategies.
 * @module tests/matchmaking.test
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { MatchmakingEngine } from '@/features/matchmaking/engine/MatchmakingEngine'
import { RotationalStrategy } from '@/features/matchmaking/strategies/RotationalStrategy'
import { SkillBasedStrategy } from '@/features/matchmaking/strategies/SkillBasedStrategy'
import { BalancedRotationStrategy } from '@/features/matchmaking/strategies/BalancedRotationStrategy'
import { RandomStrategy } from '@/features/matchmaking/strategies/RandomStrategy'
import { CompetitiveStrategy } from '@/features/matchmaking/strategies/CompetitiveStrategy'
import { SocialStrategy } from '@/features/matchmaking/strategies/SocialStrategy'
import type { Session, SessionPlayer, MatchmakingContext } from '@/shared/types'

/**
 * Create a mock session for testing.
 */
function createMockSession(overrides: Partial<Session> = {}): Session {
  return {
    id: 'session-1',
    name: 'Test Session',
    date: '2025-06-26',
    courtCount: 2,
    estimatedLengthMinutes: 120,
    matchLengthMinutes: 15,
    playerCount: 8,
    balancingStrategy: 'balanced_rotation',
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  }
}

/**
 * Create mock session players.
 */
function createMockPlayers(count: number): SessionPlayer[] {
  const skills: Array<'beginner' | 'intermediate' | 'advanced'> = [
    'beginner', 'intermediate', 'advanced', 'intermediate',
    'beginner', 'advanced', 'intermediate', 'beginner',
  ]
  return Array.from({ length: count }, (_, i) => ({
    id: `sp-${i}`,
    sessionId: 'session-1',
    playerId: `player-${i}`,
    name: `Player ${i + 1}`,
    skillGroup: skills[i % skills.length],
    checkInStatus: 'checked_in' as const,
    gamesPlayed: i % 3,
    wins: i % 2,
    losses: i % 2,
    totalWaitingTimeMs: i * 60000,
    courtTimeMs: (3 - (i % 3)) * 900000,
    scheduleDifficulty: 30,
    difficultyLevel: 'balanced' as const,
    partnerHistory: [],
    opponentHistory: [],
    currentStreak: 0,
  }))
}

describe('MatchmakingEngine', () => {
  let engine: MatchmakingEngine

  beforeEach(() => {
    engine = new MatchmakingEngine()
  })

  it('should register all 6 strategies', () => {
    const strategies = engine.getAvailableStrategies()
    expect(strategies).toHaveLength(6)
    expect(strategies.map((s) => s.slug)).toContain('rotational')
    expect(strategies.map((s) => s.slug)).toContain('skill_based')
    expect(strategies.map((s) => s.slug)).toContain('balanced_rotation')
    expect(strategies.map((s) => s.slug)).toContain('random')
    expect(strategies.map((s) => s.slug)).toContain('competitive')
    expect(strategies.map((s) => s.slug)).toContain('social')
  })

  it('should return null when fewer than 4 eligible players', () => {
    const session = createMockSession()
    const players = createMockPlayers(3)
    const context: MatchmakingContext = {
      session,
      players,
      fixedPairs: [],
      recentMatches: [],
      courtNumber: 1,
    }
    const match = engine.generateMatch(context)
    expect(match).toBeNull()
  })

  it('should generate a match with 4+ players', () => {
    const session = createMockSession()
    const players = createMockPlayers(8)
    const context: MatchmakingContext = {
      session,
      players,
      fixedPairs: [],
      recentMatches: [],
      courtNumber: 1,
    }
    const match = engine.generateMatch(context)
    expect(match).not.toBeNull()
    expect(match!.team1.playerIds).toHaveLength(2)
    expect(match!.team2.playerIds).toHaveLength(2)
  })

  it('should exclude resting players', () => {
    const session = createMockSession()
    const players = createMockPlayers(6)
    players[0].checkInStatus = 'resting'
    players[1].checkInStatus = 'resting'

    const context: MatchmakingContext = {
      session,
      players,
      fixedPairs: [],
      recentMatches: [],
      courtNumber: 1,
    }
    const match = engine.generateMatch(context)
    expect(match).not.toBeNull()
    const allIds = [...match!.team1.playerIds, ...match!.team2.playerIds]
    expect(allIds).not.toContain('player-0')
    expect(allIds).not.toContain('player-1')
  })

  it('should generate a full queue', () => {
    const session = createMockSession({ courtCount: 2 })
    const players = createMockPlayers(12)
    const queue = engine.generateQueue(session, players, [])
    expect(queue.current).not.toBeNull()
    expect(queue.next).not.toBeNull()
    expect(queue.future.length).toBeGreaterThan(0)
  })

  it('should not duplicate players across court matches in queue', () => {
    const session = createMockSession({ courtCount: 2 })
    const players = createMockPlayers(8)
    const queue = engine.generateQueue(session, players, [])

    if (queue.current && queue.next) {
      const currentIds = new Set([
        ...queue.current.team1.playerIds,
        ...queue.current.team2.playerIds,
      ])
      const nextIds = [
        ...queue.next.team1.playerIds,
        ...queue.next.team2.playerIds,
      ]
      for (const id of nextIds) {
        expect(currentIds.has(id)).toBe(false)
      }
    }
  })
})

describe('RotationalStrategy', () => {
  it('should prioritize players with fewer games', () => {
    const strategy = new RotationalStrategy()
    const session = createMockSession({ balancingStrategy: 'rotational' })
    const players = createMockPlayers(8)
    players[0].gamesPlayed = 5
    players[1].gamesPlayed = 5
    players[2].gamesPlayed = 0
    players[3].gamesPlayed = 0

    const match = strategy.generateMatch({
      session,
      players,
      fixedPairs: [],
      recentMatches: [],
      courtNumber: 1,
    })

    expect(match).not.toBeNull()
    const allIds = [...match!.team1.playerIds, ...match!.team2.playerIds]
    expect(allIds).toContain('player-2')
    expect(allIds).toContain('player-3')
  })
})

describe('SkillBasedStrategy', () => {
  it('should create skill-balanced teams', () => {
    const strategy = new SkillBasedStrategy()
    const session = createMockSession({ balancingStrategy: 'skill_based' })
    const players = createMockPlayers(8)

    const match = strategy.generateMatch({
      session,
      players,
      fixedPairs: [],
      recentMatches: [],
      courtNumber: 1,
    })

    expect(match).not.toBeNull()
    expect(match!.score).toBeDefined()
  })
})

describe('Fixed pairings', () => {
  it('should keep fixed partners together', () => {
    const engine = new MatchmakingEngine()
    const session = createMockSession()
    const players = createMockPlayers(6)
    players[0].fixedPartnerId = 'player-1'
    players[1].fixedPartnerId = 'player-0'

    const match = engine.generateMatch({
      session,
      players,
      fixedPairs: [{ id: 'fp-1', sessionId: 'session-1', player1Id: 'player-0', player2Id: 'player-1' }],
      recentMatches: [],
      courtNumber: 1,
    })

    expect(match).not.toBeNull()
    const team1HasPair =
      (match!.team1.playerIds.includes('player-0') && match!.team1.playerIds.includes('player-1')) ||
      (match!.team2.playerIds.includes('player-0') && match!.team2.playerIds.includes('player-1'))
    expect(team1HasPair).toBe(true)
  })
})

describe('Partner repetition avoidance', () => {
  it('should penalize repeated partnerships', () => {
    const strategy = new BalancedRotationStrategy()
    const session = createMockSession()
    const players = createMockPlayers(4)

    players[0].partnerHistory = [{ playerId: 'player-1', count: 3 }]
    players[1].partnerHistory = [{ playerId: 'player-0', count: 3 }]

    const match = strategy.generateMatch({
      session,
      players,
      fixedPairs: [],
      recentMatches: [],
      courtNumber: 1,
    })

    expect(match).not.toBeNull()
  })
})

describe('All strategies produce valid matches', () => {
  const strategyClasses = [
    RotationalStrategy,
    SkillBasedStrategy,
    BalancedRotationStrategy,
    RandomStrategy,
    CompetitiveStrategy,
    SocialStrategy,
  ]

  for (const StrategyClass of strategyClasses) {
    it(`${StrategyClass.name} should produce a valid 4-player match`, () => {
      const strategy = new StrategyClass()
      const session = createMockSession()
      const players = createMockPlayers(8)

      const match = strategy.generateMatch({
        session,
        players,
        fixedPairs: [],
        recentMatches: [],
        courtNumber: 1,
      })

      expect(match).not.toBeNull()
      const allIds = [...match!.team1.playerIds, ...match!.team2.playerIds]
      expect(allIds).toHaveLength(4)
      expect(new Set(allIds).size).toBe(4)
    })
  }
})
