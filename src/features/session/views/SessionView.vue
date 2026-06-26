<script setup lang="ts">
/**
 * Active session management view.
 * @component SessionView
 */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useConfirm } from 'primevue/useconfirm'
import { useSessionStore } from '@/shared/stores/sessionStore'
import { matchmakingEngine } from '@/features/matchmaking/engine/MatchmakingEngine'
import { formatDate } from '@/shared/utils/helpers'
import type { BalancingStrategy } from '@/shared/types'
import Select from 'primevue/select'

const router = useRouter()
const confirm = useConfirm()
const sessionStore = useSessionStore()

const strategies = matchmakingEngine.getAvailableStrategies()
const currentStrategy = computed({
  get: () => sessionStore.session?.balancingStrategy ?? 'balanced_rotation',
  set: (val: BalancingStrategy) => sessionStore.changeStrategy(val),
})

function confirmEndSession(): void {
  confirm.require({
    message: 'This ends the session for everyone. Completed match data is kept.',
    header: 'End session',
    acceptClass: 'btn-primary',
    accept: async () => {
      await sessionStore.endSession()
      router.push('/')
    },
  })
}
</script>

<template>
  <div v-if="!sessionStore.session" class="card empty-state">
    <h2 class="type-heading mb-2">No active session</h2>
    <button class="btn-primary" @click="router.push('/session/new')">
      Start session
    </button>
  </div>

  <div v-else class="page">
    <header class="page-header">
      <div>
        <h1 class="type-heading">{{ sessionStore.session.name }}</h1>
        <p class="type-caption mt-1">
          {{ formatDate(sessionStore.session.date) }}
          · {{ sessionStore.session.courtCount }} courts
          · {{ sessionStore.checkedInPlayers.length }} checked in
        </p>
      </div>
      <button class="btn-secondary" @click="confirmEndSession">
        End session
      </button>
    </header>

    <div class="card">
      <label for="strategy-select" class="field-label">Balancing strategy</label>
      <Select
        id="strategy-select"
        v-model="currentStrategy"
        :options="strategies"
        option-label="name"
        option-value="slug"
        class="w-full max-w-sm"
      />
    </div>

    <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <div class="card" style="padding: var(--space-6)">
        <p class="stat-value">{{ sessionStore.checkedInPlayers.length }}</p>
        <p class="type-caption mt-1">Checked in</p>
      </div>
      <div class="card" style="padding: var(--space-6)">
        <p class="stat-value">{{ sessionStore.waitingPlayers.length }}</p>
        <p class="type-caption mt-1">Waiting</p>
      </div>
      <div class="card" style="padding: var(--space-6)">
        <p class="stat-value">{{ sessionStore.restingPlayers.length }}</p>
        <p class="type-caption mt-1">Resting</p>
      </div>
      <div class="card" style="padding: var(--space-6)">
        <p class="stat-value">{{ sessionStore.completedMatches.length }}</p>
        <p class="type-caption mt-1">Matches</p>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <button class="card text-left" style="padding: var(--space-6)" @click="router.push('/players')">
        <h3 class="type-heading">Participants</h3>
        <p class="type-caption mt-1">Check in, rest, or edit</p>
      </button>
      <button class="card text-left" style="padding: var(--space-6)" @click="router.push('/matches')">
        <h3 class="type-heading">Match queue</h3>
        <p class="type-caption mt-1">Review and start matches</p>
      </button>
      <button class="card text-left" style="padding: var(--space-6)" @click="router.push('/scoreboard')">
        <h3 class="type-heading">Scoreboard</h3>
        <p class="type-caption mt-1">View standings</p>
      </button>
    </div>
  </div>
</template>
