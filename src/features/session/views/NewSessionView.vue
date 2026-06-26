<script setup lang="ts">
/**
 * New session configuration view.
 * @component NewSessionView
 */
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore } from '@/shared/stores/sessionStore'
import { matchmakingEngine } from '@/features/matchmaking/engine/MatchmakingEngine'
import { requiresSkillAssignment } from '@/shared/types'
import type { BalancingStrategy } from '@/shared/types'
import Select from 'primevue/select'
import InputNumber from 'primevue/inputnumber'

const router = useRouter()
const sessionStore = useSessionStore()

const name = ref('Club session')
const date = ref(new Date().toISOString().split('T')[0])
const courtCount = ref(2)
const estimatedLength = ref(120)
const matchLength = ref(15)
const playerCount = ref(20)
const strategy = ref<BalancingStrategy>('balanced_rotation')
const isSubmitting = ref(false)

const strategies = matchmakingEngine.getAvailableStrategies()

async function handleContinue(): Promise<void> {
  isSubmitting.value = true
  try {
    await sessionStore.createDraftSession({
      name: name.value,
      date: date.value,
      courtCount: courtCount.value,
      estimatedLengthMinutes: estimatedLength.value,
      matchLengthMinutes: matchLength.value,
      playerCount: playerCount.value,
      balancingStrategy: strategy.value,
    })
    router.push('/session/setup/import')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="page mx-auto max-w-xl">
    <header>
      <h1 class="type-heading">New session</h1>
      <p class="type-caption mt-1">Set courts and timing, then import your participant list.</p>
    </header>

    <form class="card space-y-6" @submit.prevent="handleContinue">
      <div>
        <label for="session-name" class="field-label">Session name</label>
        <input id="session-name" v-model="name" type="text" class="input-field" required />
      </div>

      <div>
        <label for="session-date" class="field-label">Date</label>
        <input id="session-date" v-model="date" type="date" class="input-field" required />
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div>
          <label for="court-count" class="field-label">Courts</label>
          <InputNumber id="court-count" v-model="courtCount" :min="1" :max="12" class="w-full" />
        </div>
        <div>
          <label for="player-count" class="field-label">Expected players</label>
          <InputNumber id="player-count" v-model="playerCount" :min="4" :max="60" class="w-full" />
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div>
          <label for="session-length" class="field-label">Session length (min)</label>
          <InputNumber
            id="session-length"
            v-model="estimatedLength"
            :min="30"
            :max="480"
            :step="15"
            class="w-full"
          />
        </div>
        <div>
          <label for="match-length" class="field-label">Match length (min)</label>
          <InputNumber
            id="match-length"
            v-model="matchLength"
            :min="5"
            :max="60"
            :step="5"
            class="w-full"
          />
        </div>
      </div>

      <div>
        <label for="strategy" class="field-label">Balancing strategy</label>
        <Select
          id="strategy"
          v-model="strategy"
          :options="strategies"
          option-label="name"
          option-value="slug"
          class="w-full"
        />
        <p v-if="requiresSkillAssignment(strategy)" class="type-caption mt-2">
          Skill based strategy requires assigning levels after import.
        </p>
        <p v-else class="type-caption mt-2">
          You can start the session right after importing participants.
        </p>
      </div>

      <div class="flex gap-3 pt-2">
        <button type="submit" class="btn-primary flex-1" :disabled="isSubmitting">
          {{ isSubmitting ? 'Creating…' : 'Continue to import' }}
        </button>
        <button type="button" class="btn-secondary" @click="router.push('/')">
          Cancel
        </button>
      </div>
    </form>
  </div>
</template>
