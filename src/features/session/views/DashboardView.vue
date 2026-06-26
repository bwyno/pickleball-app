<script setup lang="ts">
/**
 * Home dashboard view with session overview.
 * @component DashboardView
 */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore } from '@/shared/stores/sessionStore'
import { useScoreboardStore } from '@/shared/stores/scoreboardStore'
import StatCard from '@/shared/components/StatCard.vue'
import MatchCard from '@/features/matchmaking/components/MatchCard.vue'
import SkillBadge from '@/shared/components/SkillBadge.vue'
import { formatDate } from '@/shared/utils/helpers'

const router = useRouter()
const sessionStore = useSessionStore()
const scoreboardStore = useScoreboardStore()

const hasSession = computed(() => sessionStore.session !== null)
const topPlayers = computed(() => scoreboardStore.entries.slice(0, 5))

function getPlayerSkill(id: string) {
  return sessionStore.players.find((p) => p.playerId === id)?.skillGroup ?? 'beginner'
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="type-heading">Dashboard</h1>
        <p v-if="hasSession" class="type-caption mt-1">
          {{ sessionStore.session!.name }} · {{ formatDate(sessionStore.session!.date) }}
        </p>
        <p v-else class="type-caption mt-1">No active session</p>
      </div>
      <div v-if="!hasSession">
        <button class="btn-primary" @click="router.push('/session/new')">
          Start session
        </button>
      </div>
      <div v-else-if="sessionStore.isDraft">
        <button class="btn-primary" @click="router.push('/session/setup/import')">
          Continue setup
        </button>
      </div>
      <div v-else-if="sessionStore.isActive">
        <button class="btn-secondary" @click="router.push('/session')">
          Open session
        </button>
      </div>
    </header>

    <div v-if="!hasSession" class="card empty-state">
      <h2 class="type-heading mb-2">Your club sessions live here</h2>
      <p class="type-caption mb-6 max-w-sm mx-auto">
        Create a session to schedule matches and track standings.
      </p>
      <button class="btn-primary" @click="router.push('/session/new')">
        Start session
      </button>
    </div>

    <div v-if="sessionStore.isDraft" class="card">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 class="type-heading">Session setup in progress</h2>
          <p class="type-caption mt-1">
            {{ sessionStore.players.length }} participants imported
            <template v-if="sessionStore.needsSkillAssignment">
              · {{ sessionStore.assignedSkillCount }}/{{ sessionStore.players.length }} skills assigned
            </template>
          </p>
        </div>
        <button class="btn-primary shrink-0" @click="router.push('/session/setup/import')">
          Continue setup
        </button>
      </div>
    </div>

    <template v-else-if="sessionStore.isActive">
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Courts" :value="sessionStore.session!.courtCount" />
        <StatCard label="Waiting" :value="sessionStore.waitingPlayers.length" />
        <StatCard label="Resting" :value="sessionStore.restingPlayers.length" />
        <StatCard label="Matches played" :value="sessionStore.completedMatches.length" />
      </div>

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <MatchCard
          v-if="sessionStore.matchQueue.current"
          :match="sessionStore.matchQueue.current"
          :get-player-name="sessionStore.getPlayerName"
          :get-player-skill="getPlayerSkill"
          label="Current match"
          editable
          @start="router.push('/matches')"
        />
        <div v-else class="card empty-state" style="padding: var(--space-8)">
          <p class="type-body text-secondary">
            Add at least 4 checked-in participants to generate matches.
          </p>
        </div>

        <MatchCard
          v-if="sessionStore.matchQueue.next"
          :match="sessionStore.matchQueue.next"
          :get-player-name="sessionStore.getPlayerName"
          :get-player-skill="getPlayerSkill"
          label="Up next"
        />
      </div>

      <div class="card">
        <div class="flex items-center justify-between mb-6">
          <h2 class="type-heading">Scoreboard</h2>
          <button class="btn-ghost type-caption" @click="router.push('/scoreboard')">
            View all
          </button>
        </div>

        <div v-if="topPlayers.length === 0" class="type-caption py-4">
          Standings appear after the first match.
        </div>

        <div v-else class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>Player</th>
                <th>W</th>
                <th>L</th>
                <th>Win %</th>
                <th>Streak</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="entry in topPlayers" :key="entry.playerId">
                <td>
                  {{ entry.name }}
                  <SkillBadge :skill="entry.skillGroup" class="ml-2" />
                </td>
                <td>{{ entry.wins }}</td>
                <td>{{ entry.losses }}</td>
                <td>{{ entry.winPercentage }}%</td>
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
  </div>
</template>
