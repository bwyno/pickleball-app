/**
 * Scoreboard Pinia store for computed rankings and export.
 * @module shared/stores/scoreboardStore
 */

import { defineStore } from 'pinia'
import { computed } from 'vue'
import type { ScoreboardEntry } from '@/shared/types'
import { winPercentage } from '@/shared/utils/helpers'
import { useSessionStore } from './sessionStore'

type SortField = keyof ScoreboardEntry
type SortDirection = 'asc' | 'desc'

/**
 * Scoreboard store — sortable player statistics and export data.
 */
export const useScoreboardStore = defineStore('scoreboard', () => {
  const sessionStore = useSessionStore()

  let sortField: SortField = 'wins'
  let sortDirection: SortDirection = 'desc'

  /**
   * Computed scoreboard entries from session players.
   */
  const entries = computed<ScoreboardEntry[]>(() => {
    return sessionStore.players
      .filter((p) => p.gamesPlayed > 0 || p.checkInStatus === 'checked_in')
      .map((p) => ({
        playerId: p.playerId,
        name: p.name,
        skillGroup: p.skillGroup,
        gamesPlayed: p.gamesPlayed,
        wins: p.wins,
        losses: p.losses,
        winPercentage: winPercentage(p.wins, p.gamesPlayed),
        waitingTimeMs: p.totalWaitingTimeMs,
        courtTimeMs: p.courtTimeMs,
        difficultyScore: p.scheduleDifficulty,
        difficultyLevel: p.difficultyLevel,
        currentStreak: p.currentStreak,
      }))
      .sort((a, b) => {
        const aVal = a[sortField]
        const bVal = b[sortField]
        if (typeof aVal === 'string' && typeof bVal === 'string') {
          return sortDirection === 'asc'
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal)
        }
        return sortDirection === 'asc'
          ? (aVal as number) - (bVal as number)
          : (bVal as number) - (aVal as number)
      })
  })

  /**
   * Set sort field and direction.
   * @param field - Field to sort by
   * @param direction - Sort direction
   */
  function setSort(field: SortField, direction: SortDirection = 'desc'): void {
    sortField = field
    sortDirection = direction
  }

  /**
   * Toggle sort on a field.
   * @param field - Field to toggle
   */
  function toggleSort(field: SortField): void {
    if (sortField === field) {
      sortDirection = sortDirection === 'asc' ? 'desc' : 'asc'
    } else {
      sortField = field
      sortDirection = 'desc'
    }
  }

  return {
    entries,
    setSort,
    toggleSort,
  }
})
