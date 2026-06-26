<script setup lang="ts">
/**
 * Full scoreboard view with sorting and PNG export.
 * @component ScoreboardView
 */
import { ref } from 'vue'
import { useScoreboardStore } from '@/shared/stores/scoreboardStore'
import SkillBadge from '@/shared/components/SkillBadge.vue'
import DifficultyBadge from '@/shared/components/DifficultyBadge.vue'
import { formatDuration } from '@/shared/utils/helpers'
import type { ScoreboardEntry } from '@/shared/types'
import html2canvas from 'html2canvas'

const scoreboardStore = useScoreboardStore()
const scoreboardRef = ref<HTMLElement | null>(null)
const isExporting = ref(false)

const columns: { key: keyof ScoreboardEntry; label: string }[] = [
  { key: 'name', label: 'Player' },
  { key: 'gamesPlayed', label: 'GP' },
  { key: 'wins', label: 'W' },
  { key: 'losses', label: 'L' },
  { key: 'winPercentage', label: 'Win %' },
  { key: 'waitingTimeMs', label: 'Wait' },
  { key: 'courtTimeMs', label: 'Court' },
  { key: 'difficultyLevel', label: 'Difficulty' },
  { key: 'currentStreak', label: 'Streak' },
]

function handleSort(key: keyof ScoreboardEntry): void {
  scoreboardStore.toggleSort(key)
}

async function exportPng(): Promise<void> {
  if (!scoreboardRef.value) return
  isExporting.value = true
  try {
    const canvas = await html2canvas(scoreboardRef.value, {
      backgroundColor: '#f4f4f2',
      scale: 2,
    })
    const link = document.createElement('a')
    link.download = `pickleball-scoreboard-${new Date().toISOString().split('T')[0]}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  } finally {
    isExporting.value = false
  }
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="type-heading">Scoreboard</h1>
        <p class="type-caption mt-1">{{ scoreboardStore.entries.length }} players</p>
      </div>
      <button class="btn-primary" :disabled="isExporting" @click="exportPng">
        {{ isExporting ? 'Saving…' : 'Download image' }}
      </button>
    </header>

    <div ref="scoreboardRef" class="card overflow-x-auto" style="padding: var(--space-6)">
      <div class="mb-6">
        <h2 class="type-heading">Pickleball club scoreboard</h2>
        <p class="type-caption mt-1">{{ new Date().toLocaleDateString() }}</p>
      </div>

      <div v-if="scoreboardStore.entries.length === 0" class="empty-state" style="padding: var(--space-8)">
        <h3 class="type-heading mb-2">Session standings</h3>
        <p class="type-caption">Results show up here after the first match.</p>
      </div>

      <table v-else class="data-table">
        <thead>
          <tr>
            <th
              v-for="col in columns"
              :key="col.key"
              class="cursor-pointer whitespace-nowrap"
              @click="handleSort(col.key)"
            >
              {{ col.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="entry in scoreboardStore.entries" :key="entry.playerId">
            <td>
              {{ entry.name }}
              <SkillBadge :skill="entry.skillGroup" class="ml-2" />
            </td>
            <td>{{ entry.gamesPlayed }}</td>
            <td>{{ entry.wins }}</td>
            <td>{{ entry.losses }}</td>
            <td>{{ entry.winPercentage }}%</td>
            <td class="type-caption">{{ formatDuration(entry.waitingTimeMs) }}</td>
            <td class="type-caption">{{ formatDuration(entry.courtTimeMs) }}</td>
            <td>
              <DifficultyBadge :level="entry.difficultyLevel" />
            </td>
            <td>
              <span v-if="entry.currentStreak > 0" class="badge badge-success">
                +{{ entry.currentStreak }}
              </span>
              <span v-else-if="entry.currentStreak < 0" class="badge badge-danger">
                {{ entry.currentStreak }}
              </span>
              <span v-else class="text-secondary">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
