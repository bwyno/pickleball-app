<script setup lang="ts">
/**
 * Match queue view with current, next, and future matches.
 * @component MatchesView
 */
import { ref, computed } from 'vue'
import { useSessionStore } from '@/shared/stores/sessionStore'
import MatchCard from '@/features/matchmaking/components/MatchCard.vue'
import ScoreEntryDialog from '@/features/matchmaking/components/ScoreEntryDialog.vue'
import MatchQueueEditor from '@/features/matchmaking/components/MatchQueueEditor.vue'

const sessionStore = useSessionStore()
const showScoreDialog = ref(false)

const activeMatch = computed(() => sessionStore.currentMatch)

const team1Names = computed(() => {
  if (!activeMatch.value) return ''
  return activeMatch.value.team1.playerIds
    .map((id) => sessionStore.getPlayerName(id))
    .join(' & ')
})

const team2Names = computed(() => {
  if (!activeMatch.value) return ''
  return activeMatch.value.team2.playerIds
    .map((id) => sessionStore.getPlayerName(id))
    .join(' & ')
})

function getPlayerSkill(id: string) {
  return sessionStore.players.find((p) => p.playerId === id)?.skillGroup ?? 'beginner'
}

async function handleStartMatch(): Promise<void> {
  await sessionStore.startCurrentMatch()
}

async function handleScoreSubmit(
  winningTeam: 1 | 2,
  score1: number,
  score2: number,
): Promise<void> {
  if (!activeMatch.value) return
  await sessionStore.completeMatch(activeMatch.value.id, winningTeam, score1, score2)
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="type-heading">Matches</h1>
        <p class="type-caption mt-1">{{ sessionStore.completedMatches.length }} completed</p>
      </div>
      <button class="btn-secondary" @click="sessionStore.regenerateQueue()">
        Regenerate queue
      </button>
    </header>

    <div v-if="activeMatch" class="card">
      <div class="mb-6 flex items-center justify-between gap-4">
        <div>
          <span class="badge badge-success mb-2">In progress</span>
          <h2 class="type-heading">Court {{ activeMatch.courtNumber }}</h2>
        </div>
        <button class="btn-primary" @click="showScoreDialog = true">
          Record score
        </button>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div class="surface-inset">
          <p class="type-caption mb-2">Team 1</p>
          <p v-for="id in activeMatch.team1.playerIds" :key="id" class="type-body">
            {{ sessionStore.getPlayerName(id) }}
          </p>
        </div>
        <div class="surface-inset">
          <p class="type-caption mb-2">Team 2</p>
          <p v-for="id in activeMatch.team2.playerIds" :key="id" class="type-body">
            {{ sessionStore.getPlayerName(id) }}
          </p>
        </div>
      </div>
    </div>

    <MatchQueueEditor />

    <div class="space-y-4">
      <MatchCard
        v-if="sessionStore.matchQueue.current && !activeMatch"
        :match="sessionStore.matchQueue.current"
        :get-player-name="sessionStore.getPlayerName"
        :get-player-skill="getPlayerSkill"
        label="Current match"
        editable
        @start="handleStartMatch"
      />

      <MatchCard
        v-if="sessionStore.matchQueue.next"
        :match="sessionStore.matchQueue.next"
        :get-player-name="sessionStore.getPlayerName"
        :get-player-skill="getPlayerSkill"
        label="Up next"
      />

      <template v-if="sessionStore.matchQueue.future.length > 0">
        <h2 class="type-heading mt-4">Queue</h2>
        <MatchCard
          v-for="(match, idx) in sessionStore.matchQueue.future"
          :key="idx"
          :match="match"
          :get-player-name="sessionStore.getPlayerName"
          :get-player-skill="getPlayerSkill"
          :label="`Match ${idx + 1}`"
        />
      </template>
    </div>

    <div
      v-if="!sessionStore.matchQueue.current && !activeMatch"
      class="card empty-state"
      style="padding: var(--space-8)"
    >
      <p class="type-body text-secondary">
        Add at least 4 checked-in participants to build the queue.
      </p>
    </div>
  </div>

  <ScoreEntryDialog
    v-model:visible="showScoreDialog"
    :team1-names="team1Names"
    :team2-names="team2Names"
    @submit="handleScoreSubmit"
  />
</template>
