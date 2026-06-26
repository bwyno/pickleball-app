/**
 * Supabase client and database service layer.
 * @module shared/services/supabase
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type {
  Session,
  SessionPlayer,
  Match,
  CreateSessionInput,
  AddPlayerInput,
} from '@/shared/types'
import { generateId } from '@/shared/utils/helpers'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''

/**
 * Check if Supabase is configured with valid credentials.
 * @returns True if Supabase env vars are set
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey)
}

/**
 * Supabase client singleton (null if not configured).
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

/**
 * Database row to Session type mapper.
 */
function mapSession(row: Record<string, unknown>): Session {
  return {
    id: row.id as string,
    name: row.name as string,
    date: row.date as string,
    courtCount: row.court_count as number,
    estimatedLengthMinutes: row.estimated_length_minutes as number,
    matchLengthMinutes: row.match_length_minutes as number,
    playerCount: row.player_count as number,
    balancingStrategy: row.balancing_strategy as Session['balancingStrategy'],
    status: row.status as Session['status'],
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
    endedAt: row.ended_at as string | undefined,
  }
}

/**
 * Database row to SessionPlayer mapper.
 */
function mapSessionPlayer(row: Record<string, unknown>): SessionPlayer {
  return {
    id: row.id as string,
    sessionId: row.session_id as string,
    playerId: row.player_id as string,
    name: row.name as string,
    skillGroup: row.skill_group as SessionPlayer['skillGroup'],
    checkInStatus: row.check_in_status as SessionPlayer['checkInStatus'],
    gamesPlayed: row.games_played as number,
    wins: row.wins as number,
    losses: row.losses as number,
    totalWaitingTimeMs: row.total_waiting_time_ms as number,
    courtTimeMs: row.court_time_ms as number,
    scheduleDifficulty: row.schedule_difficulty as number,
    difficultyLevel: row.difficulty_level as SessionPlayer['difficultyLevel'],
    partnerHistory: (row.partner_history as SessionPlayer['partnerHistory']) ?? [],
    opponentHistory: (row.opponent_history as SessionPlayer['opponentHistory']) ?? [],
    fixedPartnerId: row.fixed_partner_id as string | undefined,
    currentStreak: row.current_streak as number,
    lastMatchEndedAt: row.last_match_ended_at as string | undefined,
    checkedInAt: row.checked_in_at as string | undefined,
  }
}

/**
 * Database row to Match mapper.
 */
function mapMatch(row: Record<string, unknown>): Match {
  return {
    id: row.id as string,
    sessionId: row.session_id as string,
    courtNumber: row.court_number as number,
    status: row.status as Match['status'],
    queuePosition: row.queue_position as Match['queuePosition'],
    queueOrder: row.queue_order as number,
    team1: row.team1 as Match['team1'],
    team2: row.team2 as Match['team2'],
    winningTeam: row.winning_team as Match['winningTeam'],
    scoreTeam1: row.score_team1 as number | undefined,
    scoreTeam2: row.score_team2 as number | undefined,
    startedAt: row.started_at as string | undefined,
    endedAt: row.ended_at as string | undefined,
    createdAt: row.created_at as string,
  }
}

/**
 * Create a new session in Supabase.
 * @param input - Session creation input
 * @returns Created session
 */
export async function createSession(
  input: CreateSessionInput,
  status: Session['status'] = 'draft',
): Promise<Session> {
  const now = new Date().toISOString()
  const session: Session = {
    id: generateId(),
    ...input,
    status,
    createdAt: now,
    updatedAt: now,
  }

  if (!supabase) return session

  const { data, error } = await supabase
    .from('sessions')
    .insert({
      id: session.id,
      name: session.name,
      date: session.date,
      court_count: session.courtCount,
      estimated_length_minutes: session.estimatedLengthMinutes,
      match_length_minutes: session.matchLengthMinutes,
      player_count: session.playerCount,
      balancing_strategy: session.balancingStrategy,
      status: session.status,
      created_at: session.createdAt,
      updated_at: session.updatedAt,
    })
    .select()
    .single()

  if (error) throw error
  return mapSession(data)
}

/**
 * Update session in Supabase.
 * @param session - Session to update
 */
export async function updateSession(session: Session): Promise<void> {
  if (!supabase) return

  const { error } = await supabase
    .from('sessions')
    .update({
      name: session.name,
      status: session.status,
      updated_at: new Date().toISOString(),
      ended_at: session.endedAt,
    })
    .eq('id', session.id)

  if (error) throw error
}

/**
 * Get active session from Supabase.
 * @returns Active session or null
 */
export async function getActiveSession(): Promise<Session | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .in('status', ['active', 'paused', 'draft'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw error
  return data ? mapSession(data) : null
}

/**
 * Create a session player record without remote persistence.
 * @param sessionId - Session ID
 * @param input - Player input
 * @returns Session player record
 */
export function buildSessionPlayer(sessionId: string, input: AddPlayerInput): SessionPlayer {
  return {
    id: generateId(),
    sessionId,
    playerId: generateId(),
    name: input.name,
    skillGroup: input.skillGroup ?? 'unassigned',
    checkInStatus: 'checked_in',
    gamesPlayed: 0,
    wins: 0,
    losses: 0,
    totalWaitingTimeMs: 0,
    courtTimeMs: 0,
    scheduleDifficulty: 0,
    difficultyLevel: 'balanced',
    partnerHistory: [],
    opponentHistory: [],
    fixedPartnerId: input.fixedPartnerId,
    currentStreak: 0,
    checkedInAt: new Date().toISOString(),
  }
}

/**
 * Add a player to a session.
 * @param sessionId - Session ID
 * @param input - Player input
 * @returns Created session player
 */
export async function addSessionPlayer(
  sessionId: string,
  input: AddPlayerInput,
): Promise<SessionPlayer> {
  const player = buildSessionPlayer(sessionId, input)

  if (!supabase) return player

  const { data, error } = await supabase
    .from('session_players')
    .insert({
      id: player.id,
      session_id: player.sessionId,
      player_id: player.playerId,
      name: player.name,
        skill_group: player.skillGroup,
        check_in_status: player.checkInStatus,
      games_played: 0,
      wins: 0,
      losses: 0,
      total_waiting_time_ms: 0,
      court_time_ms: 0,
      schedule_difficulty: 0,
      difficulty_level: 'balanced',
      partner_history: [],
      opponent_history: [],
      fixed_partner_id: player.fixedPartnerId,
      current_streak: 0,
      checked_in_at: player.checkedInAt,
    })
    .select()
    .single()

  if (error) throw error
  return mapSessionPlayer(data)
}

/**
 * Batch update session players.
 * @param players - Players to update
 */
export async function updateSessionPlayers(players: SessionPlayer[]): Promise<void> {
  if (!supabase) return

  for (const player of players) {
    const { error } = await supabase
      .from('session_players')
      .update({
        name: player.name,
        skill_group: player.skillGroup,
        check_in_status: player.checkInStatus,
        games_played: player.gamesPlayed,
        wins: player.wins,
        losses: player.losses,
        total_waiting_time_ms: player.totalWaitingTimeMs,
        court_time_ms: player.courtTimeMs,
        schedule_difficulty: player.scheduleDifficulty,
        difficulty_level: player.difficultyLevel,
        partner_history: player.partnerHistory,
        opponent_history: player.opponentHistory,
        fixed_partner_id: player.fixedPartnerId,
        current_streak: player.currentStreak,
        last_match_ended_at: player.lastMatchEndedAt,
      })
      .eq('id', player.id)

    if (error) throw error
  }
}

/**
 * Get session players from Supabase.
 * @param sessionId - Session ID
 * @returns Session players
 */
export async function getSessionPlayers(sessionId: string): Promise<SessionPlayer[]> {
  if (!supabase) return []

  const { data, error } = await supabase
    .from('session_players')
    .select('*')
    .eq('session_id', sessionId)

  if (error) throw error
  return (data ?? []).map(mapSessionPlayer)
}

/**
 * Save a match to Supabase.
 * @param match - Match to save
 */
export async function saveMatch(match: Match): Promise<void> {
  if (!supabase) return

  const { error } = await supabase.from('matches').upsert({
    id: match.id,
    session_id: match.sessionId,
    court_number: match.courtNumber,
    status: match.status,
    queue_position: match.queuePosition,
    queue_order: match.queueOrder,
    team1: match.team1,
    team2: match.team2,
    winning_team: match.winningTeam,
    score_team1: match.scoreTeam1,
    score_team2: match.scoreTeam2,
    started_at: match.startedAt,
    ended_at: match.endedAt,
    created_at: match.createdAt,
  })

  if (error) throw error
}

/**
 * Get matches for a session.
 * @param sessionId - Session ID
 * @returns Session matches
 */
export async function getSessionMatches(sessionId: string): Promise<Match[]> {
  if (!supabase) return []

  const { data, error } = await supabase
    .from('matches')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return (data ?? []).map(mapMatch)
}

/**
 * Process pending sync queue items when back online.
 * @param items - Sync queue items
 */
export async function processSyncQueue(
  items: { table: string; operation: string; payload: Record<string, unknown> }[],
): Promise<void> {
  if (!supabase) return

  for (const item of items) {
    if (item.operation === 'insert' || item.operation === 'update') {
      await supabase.from(item.table).upsert(item.payload)
    } else if (item.operation === 'delete') {
      await supabase.from(item.table).delete().eq('id', item.payload.id)
    }
  }
}
