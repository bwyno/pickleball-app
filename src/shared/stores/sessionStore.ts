/**
 * Main session Pinia store managing session lifecycle and state.
 * @module shared/stores/sessionStore
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  Session,
  SessionPlayer,
  Match,
  FixedPair,
  CreateSessionInput,
  AddPlayerInput,
  ProposedMatch,
  MatchQueueResult,
  BalancingStrategy,
  AssignableSkillGroup,
} from '@/shared/types'
import { requiresSkillAssignment } from '@/shared/types'
import { generateId } from '@/shared/utils/helpers'
import { matchmakingEngine } from '@/features/matchmaking/engine/MatchmakingEngine'
import { applyMatchResults } from '@/shared/utils/stats'
import * as offline from '@/shared/services/offlineStorage'
import * as supabaseService from '@/shared/services/supabase'

/**
 * Session store — central state management for active sessions.
 */
export const useSessionStore = defineStore('session', () => {
  const session = ref<Session | null>(null)
  const players = ref<SessionPlayer[]>([])
  const matches = ref<Match[]>([])
  const fixedPairs = ref<FixedPair[]>([])
  const matchQueue = ref<MatchQueueResult>({ current: null, next: null, future: [] })
  const isLoading = ref(false)
  const isOnline = ref(navigator.onLine)
  const matchStartTime = ref<number | null>(null)

  const isActive = computed(() => session.value?.status === 'active')
  const isDraft = computed(() => session.value?.status === 'draft')
  const needsSkillAssignment = computed(() =>
    session.value ? requiresSkillAssignment(session.value.balancingStrategy) : false,
  )
  const assignedSkillCount = computed(() =>
    players.value.filter((p) => p.skillGroup !== 'unassigned').length,
  )
  const allSkillsAssigned = computed(() =>
    players.value.length > 0 && players.value.every((p) => p.skillGroup !== 'unassigned'),
  )
  const canActivateSession = computed(() => {
    if (!session.value || players.value.length < 4) return false
    if (needsSkillAssignment.value) return allSkillsAssigned.value
    return true
  })

  const checkedInPlayers = computed(() =>
    players.value.filter((p) => p.checkInStatus === 'checked_in'),
  )
  const restingPlayers = computed(() =>
    players.value.filter((p) => p.checkInStatus === 'resting'),
  )
  const waitingPlayers = computed(() =>
    players.value.filter((p) => {
      if (p.checkInStatus !== 'checked_in') return false
      const playingIds = new Set<string>()
      if (matchQueue.value.current) {
        for (const id of [
          ...matchQueue.value.current.team1.playerIds,
          ...matchQueue.value.current.team2.playerIds,
        ]) {
          playingIds.add(id)
        }
      }
      return !playingIds.has(p.playerId)
    }),
  )
  const completedMatches = computed(() =>
    matches.value.filter((m) => m.status === 'completed'),
  )
  const currentMatch = computed(() =>
    matches.value.find((m) => m.status === 'in_progress'),
  )

  /**
   * Initialize store — load active or draft session from local/remote storage.
   */
  async function initialize(): Promise<void> {
    isLoading.value = true
    try {
      window.addEventListener('online', () => { isOnline.value = true; syncPending() })
      window.addEventListener('offline', () => { isOnline.value = false })

      let currentSession = await offline.getActiveSessionLocal()

      if (!currentSession && isOnline.value) {
        currentSession = (await supabaseService.getActiveSession()) ?? undefined
      }

      if (currentSession) {
        session.value = currentSession
        players.value = await offline.getPlayersLocal(currentSession.id)
        matches.value = await offline.getMatchesLocal(currentSession.id)
        fixedPairs.value = await offline.getFixedPairsLocal(currentSession.id)

        if (players.value.length === 0 && isOnline.value) {
          players.value = await supabaseService.getSessionPlayers(currentSession.id)
          await offline.savePlayersLocal(players.value)
        }

        if (matches.value.length === 0 && isOnline.value) {
          matches.value = await supabaseService.getSessionMatches(currentSession.id)
          await offline.saveMatchesLocal(matches.value)
        }

        if (isActive.value) {
          regenerateQueue()
        }
      }
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Create a draft session for setup (import + skill assignment).
   * @param input - Session configuration
   */
  async function createDraftSession(input: CreateSessionInput): Promise<void> {
    isLoading.value = true
    try {
      const newSession = await supabaseService.createSession(input, 'draft')
      session.value = newSession
      players.value = []
      matches.value = []
      fixedPairs.value = []
      matchQueue.value = { current: null, next: null, future: [] }
      await offline.saveSessionLocal(newSession)
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Activate a draft session and begin matchmaking.
   */
  async function activateSession(): Promise<void> {
    if (!session.value || !canActivateSession.value) return

    session.value.status = 'active'
    session.value.updatedAt = new Date().toISOString()

    await offline.saveSessionLocal(session.value)
    if (isOnline.value) {
      await supabaseService.updateSession(session.value)
    }

    regenerateQueue()
  }

  /**
   * Start a new session (legacy — creates draft then activates immediately without players).
   * @param input - Session configuration
   */
  async function startSession(input: CreateSessionInput): Promise<void> {
    await createDraftSession(input)
  }

  /**
   * Bulk import participants by name.
   * @param names - Participant names to import
   */
  async function importPlayers(names: string[]): Promise<void> {
    if (!session.value) return

    const newPlayers: SessionPlayer[] = []
    for (const name of names) {
      const trimmed = name.trim()
      if (!trimmed) continue

      if (isOnline.value) {
        const player = await supabaseService.addSessionPlayer(session.value.id, { name: trimmed })
        newPlayers.push(player)
      } else {
        newPlayers.push(
          supabaseService.buildSessionPlayer(session.value.id, { name: trimmed }),
        )
      }
    }

    players.value.push(...newPlayers)
    await offline.savePlayersLocal(players.value)
  }

  /**
   * Bulk assign skill level to multiple players.
   * @param playerIds - Player IDs to update
   * @param skill - Skill level to assign
   */
  async function bulkAssignSkill(playerIds: string[], skill: AssignableSkillGroup): Promise<void> {
    const idSet = new Set(playerIds)
    for (const player of players.value) {
      if (idSet.has(player.playerId)) {
        player.skillGroup = skill
      }
    }
    await offline.savePlayersLocal(players.value)
    if (isActive.value) {
      if (isOnline.value) await supabaseService.updateSessionPlayers(players.value)
      regenerateQueue()
    }
  }

  /**
   * End the current session.
   */
  async function endSession(): Promise<void> {
    if (!session.value) return

    session.value.status = 'ended'
    session.value.endedAt = new Date().toISOString()
    session.value.updatedAt = new Date().toISOString()

    await offline.saveSessionLocal(session.value)
    if (isOnline.value) {
      await supabaseService.updateSession(session.value)
    } else {
      await offline.enqueueSync('sessions', 'update', session.value as unknown as Record<string, unknown>)
    }
  }

  /**
   * Add a player to the session.
   * @param input - Player details
   */
  async function addPlayer(input: AddPlayerInput): Promise<void> {
    if (!session.value) return

    const player = await supabaseService.addSessionPlayer(session.value.id, input)
    players.value.push(player)
    await offline.savePlayersLocal(players.value)
    if (isActive.value) regenerateQueue()
  }

  /**
   * Remove a player from the session.
   * @param playerId - Player ID to remove
   */
  async function removePlayer(playerId: string): Promise<void> {
    players.value = players.value.filter((p) => p.playerId !== playerId)
    await offline.savePlayersLocal(players.value)
    if (isActive.value) regenerateQueue()
  }

  /**
   * Update a player's details.
   * @param playerId - Player ID
   * @param updates - Partial player updates
   */
  async function updatePlayer(
    playerId: string,
    updates: Partial<Pick<SessionPlayer, 'name' | 'skillGroup' | 'fixedPartnerId'>>,
  ): Promise<void> {
    const idx = players.value.findIndex((p) => p.playerId === playerId)
    if (idx === -1) return
    players.value[idx] = { ...players.value[idx], ...updates }
    await offline.savePlayersLocal(players.value)
    if (isActive.value) {
      if (isOnline.value) await supabaseService.updateSessionPlayers([players.value[idx]])
      regenerateQueue()
    }
  }

  /**
   * Check in a player.
   * @param playerId - Player ID
   */
  async function checkInPlayer(playerId: string): Promise<void> {
    const player = players.value.find((p) => p.playerId === playerId)
    if (!player) return
    player.checkInStatus = 'checked_in'
    player.checkedInAt = new Date().toISOString()
    await offline.savePlayersLocal(players.value)
    if (isActive.value) regenerateQueue()
  }

  /**
   * Check out a player.
   * @param playerId - Player ID
   */
  async function checkOutPlayer(playerId: string): Promise<void> {
    const player = players.value.find((p) => p.playerId === playerId)
    if (!player) return
    player.checkInStatus = 'checked_out'
    await offline.savePlayersLocal(players.value)
    if (isActive.value) regenerateQueue()
  }

  /**
   * Send a player to the rest area.
   * @param playerId - Player ID
   */
  async function restPlayer(playerId: string): Promise<void> {
    const player = players.value.find((p) => p.playerId === playerId)
    if (!player) return
    player.checkInStatus = 'resting'
    await offline.savePlayersLocal(players.value)
    if (isActive.value) regenerateQueue()
  }

  /**
   * Return a resting player to active play.
   * @param playerId - Player ID
   */
  async function returnFromRest(playerId: string): Promise<void> {
    const player = players.value.find((p) => p.playerId === playerId)
    if (!player) return
    player.checkInStatus = 'checked_in'
    await offline.savePlayersLocal(players.value)
    if (isActive.value) regenerateQueue()
  }

  /**
   * Set a fixed partner pairing.
   * @param player1Id - First player ID
   * @param player2Id - Second player ID
   */
  async function setFixedPair(player1Id: string, player2Id: string): Promise<void> {
    if (!session.value) return

    const p1 = players.value.find((p) => p.playerId === player1Id)
    const p2 = players.value.find((p) => p.playerId === player2Id)
    if (p1) p1.fixedPartnerId = player2Id
    if (p2) p2.fixedPartnerId = player1Id

    const pair: FixedPair = {
      id: generateId(),
      sessionId: session.value.id,
      player1Id,
      player2Id,
    }
    fixedPairs.value.push(pair)

    await offline.savePlayersLocal(players.value)
    await offline.saveFixedPairsLocal(fixedPairs.value)
    if (isActive.value) regenerateQueue()
  }

  /**
   * Regenerate the match queue using the current strategy.
   */
  function regenerateQueue(): void {
    if (!session.value || session.value.status !== 'active') return
    matchQueue.value = matchmakingEngine.generateQueue(
      session.value,
      players.value,
      fixedPairs.value,
      matches.value.filter((m) => m.status === 'completed'),
    )
  }

  /**
   * Update queue after manual drag-and-drop edit.
   * @param editedMatch - Modified match proposal
   */
  function updateQueueAfterEdit(editedMatch: ProposedMatch): void {
    if (!session.value) return
    matchQueue.value = matchmakingEngine.regenerateAfterEdit(
      session.value,
      players.value,
      fixedPairs.value,
      editedMatch,
      matches.value.filter((m) => m.status === 'completed'),
    )
  }

  /**
   * Start the current queued match.
   */
  async function startCurrentMatch(): Promise<void> {
    if (!session.value || !matchQueue.value.current) return

    const proposed = matchQueue.value.current
    const match: Match = {
      id: generateId(),
      sessionId: session.value.id,
      courtNumber: proposed.courtNumber,
      status: 'in_progress',
      queuePosition: 'current',
      queueOrder: 0,
      team1: proposed.team1,
      team2: proposed.team2,
      startedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    }

    matches.value.push(match)
    matchStartTime.value = Date.now()
    await offline.saveMatchesLocal(matches.value)
    if (isOnline.value) await supabaseService.saveMatch(match)
  }

  /**
   * Complete a match with score.
   */
  async function completeMatch(
    matchId: string,
    winningTeam: 1 | 2,
    scoreTeam1: number,
    scoreTeam2: number,
  ): Promise<void> {
    const match = matches.value.find((m) => m.id === matchId)
    if (!match) return

    const durationMs = matchStartTime.value
      ? Date.now() - matchStartTime.value
      : (session.value?.matchLengthMinutes ?? 15) * 60 * 1000

    match.status = 'completed'
    match.winningTeam = winningTeam
    match.scoreTeam1 = scoreTeam1
    match.scoreTeam2 = scoreTeam2
    match.endedAt = new Date().toISOString()

    players.value = applyMatchResults(players.value, match, durationMs)
    matchStartTime.value = null

    await offline.saveMatchesLocal(matches.value)
    await offline.savePlayersLocal(players.value)

    if (isOnline.value) {
      await supabaseService.saveMatch(match)
      await supabaseService.updateSessionPlayers(players.value)
    }

    regenerateQueue()
  }

  /**
   * Change balancing strategy mid-session.
   * @param strategy - New strategy
   */
  function changeStrategy(strategy: BalancingStrategy): void {
    if (!session.value) return
    session.value.balancingStrategy = strategy
    offline.saveSessionLocal(session.value)
    if (isActive.value) regenerateQueue()
  }

  /**
   * Sync pending offline changes when back online.
   */
  async function syncPending(): Promise<void> {
    const queue = await offline.getSyncQueue()
    if (queue.length === 0) return

    await supabaseService.processSyncQueue(queue)
    await offline.clearSyncQueue(queue.map((q) => q.id))
  }

  /**
   * Sync skill assignments from UI state (drag-and-drop columns).
   * @param assignments - Player ID to skill group mapping
   */
  async function syncPlayerSkills(
    assignments: { playerId: string; skillGroup: import('@/shared/types').SkillGroup }[],
  ): Promise<void> {
    for (const { playerId, skillGroup } of assignments) {
      const player = players.value.find((p) => p.playerId === playerId)
      if (player) player.skillGroup = skillGroup
    }
    await offline.savePlayersLocal(players.value)
    if (isOnline.value) await supabaseService.updateSessionPlayers(players.value)
    if (isActive.value) regenerateQueue()
  }

  /**
   * Get player name by ID.
   * @param playerId - Player ID
   * @returns Player name or 'Unknown'
   */
  function getPlayerName(playerId: string): string {
    return players.value.find((p) => p.playerId === playerId)?.name ?? 'Unknown'
  }

  return {
    session,
    players,
    matches,
    fixedPairs,
    matchQueue,
    isLoading,
    isOnline,
    isActive,
    isDraft,
    needsSkillAssignment,
    assignedSkillCount,
    allSkillsAssigned,
    canActivateSession,
    checkedInPlayers,
    restingPlayers,
    waitingPlayers,
    completedMatches,
    currentMatch,
    initialize,
    createDraftSession,
    activateSession,
    startSession,
    importPlayers,
    bulkAssignSkill,
    endSession,
    addPlayer,
    removePlayer,
    updatePlayer,
    checkInPlayer,
    checkOutPlayer,
    restPlayer,
    returnFromRest,
    setFixedPair,
    regenerateQueue,
    updateQueueAfterEdit,
    startCurrentMatch,
    completeMatch,
    changeStrategy,
    syncPending,
    syncPlayerSkills,
    getPlayerName,
  }
})
