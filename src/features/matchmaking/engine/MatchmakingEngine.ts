/**
 * Central matchmaking engine that orchestrates strategy selection and queue generation.
 * @module features/matchmaking/engine/MatchmakingEngine
 */

import type {
  BalancingStrategy,
  MatchmakingContext,
  ProposedMatch,
  MatchQueueResult,
  Session,
  SessionPlayer,
  FixedPair,
  Match,
} from '@/shared/types'
import { MatchmakingStrategy } from './MatchmakingStrategy'
import { RotationalStrategy } from '../strategies/RotationalStrategy'
import { SkillBasedStrategy } from '../strategies/SkillBasedStrategy'
import { BalancedRotationStrategy } from '../strategies/BalancedRotationStrategy'
import { RandomStrategy } from '../strategies/RandomStrategy'
import { CompetitiveStrategy } from '../strategies/CompetitiveStrategy'
import { SocialStrategy } from '../strategies/SocialStrategy'

/**
 * Registry of available matchmaking strategies.
 */
const STRATEGY_REGISTRY: Record<BalancingStrategy, () => MatchmakingStrategy> = {
  rotational: () => new RotationalStrategy(),
  skill_based: () => new SkillBasedStrategy(),
  balanced_rotation: () => new BalancedRotationStrategy(),
  random: () => new RandomStrategy(),
  competitive: () => new CompetitiveStrategy(),
  social: () => new SocialStrategy(),
}

/**
 * Matchmaking engine — generates fair matches using pluggable strategies.
 * @example
 * const engine = new MatchmakingEngine()
 * const queue = engine.generateQueue(session, players, fixedPairs, matches)
 */
export class MatchmakingEngine {
  private strategies: Map<BalancingStrategy, MatchmakingStrategy> = new Map()

  /**
   * Create a new matchmaking engine with all registered strategies.
   */
  constructor() {
    for (const [slug, factory] of Object.entries(STRATEGY_REGISTRY)) {
      this.strategies.set(slug as BalancingStrategy, factory())
    }
  }

  /**
   * Register a custom strategy (for future extensibility).
   * @param slug - Strategy identifier
   * @param strategy - Strategy instance
   */
  registerStrategy(slug: BalancingStrategy, strategy: MatchmakingStrategy): void {
    this.strategies.set(slug, strategy)
  }

  /**
   * Get a strategy by slug.
   * @param slug - Strategy identifier
   * @returns Strategy instance
   */
  getStrategy(slug: BalancingStrategy): MatchmakingStrategy {
    const strategy = this.strategies.get(slug)
    if (!strategy) {
      throw new Error(`Unknown matchmaking strategy: ${slug}`)
    }
    return strategy
  }

  /**
   * Get all available strategy names.
   * @returns Array of strategy info
   */
  getAvailableStrategies(): { slug: BalancingStrategy; name: string }[] {
    return Array.from(this.strategies.entries()).map(([slug, strategy]) => ({
      slug,
      name: strategy.name,
    }))
  }

  /**
   * Generate a single match for a court.
   * @param context - Matchmaking context
   * @returns Proposed match or null
   */
  generateMatch(context: MatchmakingContext): ProposedMatch | null {
    const strategy = this.getStrategy(context.session.balancingStrategy)
    return strategy.generateMatch(context)
  }

  /**
   * Generate a full match queue (current, next, future).
   * @param session - Active session
   * @param players - Session players
   * @param fixedPairs - Fixed partner pairings
   * @param recentMatches - Recent completed matches
   * @returns Match queue with current, next, and future matches
   */
  generateQueue(
    session: Session,
    players: SessionPlayer[],
    fixedPairs: FixedPair[],
    recentMatches: Match[] = [],
  ): MatchQueueResult {
    const courtCount = session.courtCount
    const usedPlayerIds = new Set<string>()
    const matches: ProposedMatch[] = []

    for (let court = 1; court <= courtCount; court++) {
      const context: MatchmakingContext = {
        session,
        players,
        fixedPairs,
        recentMatches,
        courtNumber: court,
        excludePlayerIds: Array.from(usedPlayerIds),
      }

      const match = this.generateMatch(context)
      if (match) {
        matches.push(match)
        for (const id of [...match.team1.playerIds, ...match.team2.playerIds]) {
          usedPlayerIds.add(id)
        }
      }
    }

    const futureMatches: ProposedMatch[] = []
    for (let i = 0; i < 3; i++) {
      const context: MatchmakingContext = {
        session,
        players,
        fixedPairs,
        recentMatches,
        courtNumber: (i % courtCount) + 1,
        excludePlayerIds: Array.from(usedPlayerIds),
      }
      const match = this.generateMatch(context)
      if (match) {
        futureMatches.push(match)
        for (const id of [...match.team1.playerIds, ...match.team2.playerIds]) {
          usedPlayerIds.add(id)
        }
      }
    }

    return {
      current: matches[0] ?? null,
      next: matches[1] ?? matches[0] ?? null,
      future: futureMatches,
    }
  }

  /**
   * Regenerate queue after manual player swap.
   * @param session - Active session
   * @param players - Session players
   * @param fixedPairs - Fixed pairs
   * @param lockedMatch - Match with manual edits to preserve
   * @param recentMatches - Recent matches
   * @returns Updated queue
   */
  regenerateAfterEdit(
    session: Session,
    players: SessionPlayer[],
    fixedPairs: FixedPair[],
    lockedMatch: ProposedMatch,
    recentMatches: Match[] = [],
  ): MatchQueueResult {
    const usedIds = new Set([
      ...lockedMatch.team1.playerIds,
      ...lockedMatch.team2.playerIds,
    ])

    const nextContext: MatchmakingContext = {
      session,
      players,
      fixedPairs,
      recentMatches,
      courtNumber: lockedMatch.courtNumber,
      excludePlayerIds: Array.from(usedIds),
    }

    const next = this.generateMatch(nextContext)
    if (next) {
      for (const id of [...next.team1.playerIds, ...next.team2.playerIds]) {
        usedIds.add(id)
      }
    }

    const future: ProposedMatch[] = []
    for (let i = 0; i < 3; i++) {
      const context: MatchmakingContext = {
        session,
        players,
        fixedPairs,
        recentMatches,
        courtNumber: ((lockedMatch.courtNumber + i) % session.courtCount) + 1,
        excludePlayerIds: Array.from(usedIds),
      }
      const match = this.generateMatch(context)
      if (match) {
        future.push(match)
        for (const id of [...match.team1.playerIds, ...match.team2.playerIds]) {
          usedIds.add(id)
        }
      }
    }

    return {
      current: lockedMatch,
      next,
      future,
    }
  }
}

/** Singleton matchmaking engine instance */
export const matchmakingEngine = new MatchmakingEngine()
