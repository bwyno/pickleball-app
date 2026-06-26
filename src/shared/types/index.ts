/**
 * Core type definitions for the Pickleball Club Session Manager.
 * @module shared/types
 */

/** Skill level grouping for players */
export type SkillGroup =
  | 'unassigned'
  | 'beginner'
  | 'lower_intermediate'
  | 'intermediate'
  | 'upper_intermediate'
  | 'advanced'

/** Skill levels that can be assigned by organizers */
export type AssignableSkillGroup = Exclude<SkillGroup, 'unassigned'>

/** Session lifecycle status */
export type SessionStatus = 'draft' | 'active' | 'paused' | 'ended'

/** Match lifecycle status */
export type MatchStatus = 'queued' | 'current' | 'in_progress' | 'completed' | 'cancelled'

/** Queue position for suggested matches */
export type QueuePosition = 'current' | 'next' | 'future'

/** Balancing algorithm identifiers */
export type BalancingStrategy =
  | 'rotational'
  | 'skill_based'
  | 'balanced_rotation'
  | 'random'
  | 'competitive'
  | 'social'

/** Schedule difficulty classification */
export type DifficultyLevel = 'easy' | 'balanced' | 'hard'

/** Player check-in status */
export type CheckInStatus = 'checked_in' | 'checked_out' | 'resting'

/**
 * Numeric weight for skill groups used in matchmaking calculations.
 */
export const SKILL_WEIGHTS: Record<SkillGroup, number> = {
  unassigned: 3,
  beginner: 1,
  lower_intermediate: 2,
  intermediate: 3,
  upper_intermediate: 4,
  advanced: 5,
}

/**
 * Human-readable labels for skill groups.
 */
export const SKILL_LABELS: Record<SkillGroup, string> = {
  unassigned: 'Unassigned',
  beginner: 'Beginner',
  lower_intermediate: 'Lower intermediate',
  intermediate: 'Intermediate',
  upper_intermediate: 'Upper intermediate',
  advanced: 'Advanced',
}

/** Assignable skill options for dropdowns and bulk actions */
export const ASSIGNABLE_SKILLS: AssignableSkillGroup[] = [
  'beginner',
  'lower_intermediate',
  'intermediate',
  'upper_intermediate',
  'advanced',
]

/**
 * Whether a balancing strategy requires skill assignment before starting.
 * @param strategy - Balancing strategy slug
 * @returns True if skill assignment screen is required
 */
export function requiresSkillAssignment(strategy: BalancingStrategy): boolean {
  return strategy === 'skill_based'
}

/**
 * Session configuration and metadata.
 */
export interface Session {
  id: string
  name: string
  date: string
  courtCount: number
  estimatedLengthMinutes: number
  matchLengthMinutes: number
  playerCount: number
  balancingStrategy: BalancingStrategy
  status: SessionStatus
  createdAt: string
  updatedAt: string
  endedAt?: string
}

/**
 * Base player record (club-wide).
 */
export interface Player {
  id: string
  name: string
  skillGroup: SkillGroup
  createdAt: string
}

/**
 * Partner or opponent history entry.
 */
export interface HistoryEntry {
  playerId: string
  count: number
  lastPlayedAt?: string
}

/**
 * Session-specific player state with statistics.
 */
export interface SessionPlayer {
  id: string
  sessionId: string
  playerId: string
  name: string
  skillGroup: SkillGroup
  checkInStatus: CheckInStatus
  gamesPlayed: number
  wins: number
  losses: number
  totalWaitingTimeMs: number
  courtTimeMs: number
  scheduleDifficulty: number
  difficultyLevel: DifficultyLevel
  partnerHistory: HistoryEntry[]
  opponentHistory: HistoryEntry[]
  fixedPartnerId?: string
  currentStreak: number
  lastMatchEndedAt?: string
  checkedInAt?: string
}

/**
 * Preview row while importing participants before confirmation.
 */
export interface ImportPreviewPlayer {
  id: string
  name: string
  isDuplicate: boolean
}

/**
 * Result of parsing a pasted participant list.
 */
export interface ParseParticipantsResult {
  players: ImportPreviewPlayer[]
  duplicateNames: string[]
  ignoredLines: number
}

/**
 * Fixed partner pairing for a session.
 */
export interface FixedPair {
  id: string
  sessionId: string
  player1Id: string
  player2Id: string
}

/**
 * A team within a match (2 players for doubles).
 */
export interface MatchTeam {
  playerIds: [string, string]
}

/**
 * Match record with teams and scoring.
 */
export interface Match {
  id: string
  sessionId: string
  courtNumber: number
  status: MatchStatus
  queuePosition: QueuePosition
  queueOrder: number
  team1: MatchTeam
  team2: MatchTeam
  winningTeam?: 1 | 2
  scoreTeam1?: number
  scoreTeam2?: number
  startedAt?: string
  endedAt?: string
  createdAt: string
}

/**
 * Scoreboard row for display and export.
 */
export interface ScoreboardEntry {
  playerId: string
  name: string
  skillGroup: SkillGroup
  gamesPlayed: number
  wins: number
  losses: number
  winPercentage: number
  waitingTimeMs: number
  courtTimeMs: number
  difficultyScore: number
  difficultyLevel: DifficultyLevel
  currentStreak: number
}

/**
 * Algorithm metadata from database.
 */
export interface Algorithm {
  id: string
  name: string
  slug: BalancingStrategy
  description: string
  isActive: boolean
}

/**
 * Audit log entry for tracking changes.
 */
export interface AuditLog {
  id: string
  sessionId: string
  action: string
  entityType: string
  entityId: string
  payload: Record<string, unknown>
  createdAt: string
}

/**
 * Input for creating a new session.
 */
export interface CreateSessionInput {
  name: string
  date: string
  courtCount: number
  estimatedLengthMinutes: number
  matchLengthMinutes: number
  playerCount: number
  balancingStrategy: BalancingStrategy
}

/**
 * Input for adding a player to a session.
 */
export interface AddPlayerInput {
  name: string
  skillGroup?: SkillGroup
  fixedPartnerId?: string
}

/**
 * Context passed to matchmaking strategies.
 */
export interface MatchmakingContext {
  session: Session
  players: SessionPlayer[]
  fixedPairs: FixedPair[]
  recentMatches: Match[]
  courtNumber: number
  excludePlayerIds?: string[]
}

/**
 * A proposed match from the matchmaking engine.
 */
export interface ProposedMatch {
  courtNumber: number
  team1: MatchTeam
  team2: MatchTeam
  score: number
  reasoning?: string
}

/**
 * Result of generating multiple matches for the queue.
 */
export interface MatchQueueResult {
  current: ProposedMatch | null
  next: ProposedMatch | null
  future: ProposedMatch[]
}
