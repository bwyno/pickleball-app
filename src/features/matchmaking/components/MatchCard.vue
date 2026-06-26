<script setup lang="ts">
/**
 * Match card displaying teams and court info.
 * @component MatchCard
 */
import type { ProposedMatch } from '@/shared/types'
import SkillBadge from '@/shared/components/SkillBadge.vue'

defineProps<{
  match: ProposedMatch
  getPlayerName: (id: string) => string
  getPlayerSkill: (id: string) => import('@/shared/types').SkillGroup
  label?: string
  editable?: boolean
}>()

const emit = defineEmits<{
  start: []
}>()
</script>

<template>
  <div class="card">
    <div class="mb-6 flex items-start justify-between gap-4">
      <div>
        <p v-if="label" class="type-caption mb-1">{{ label }}</p>
        <h3 class="type-heading">Court {{ match.courtNumber }}</h3>
      </div>
      <button v-if="editable" class="btn-primary" @click="emit('start')">
        Start match
      </button>
    </div>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div class="surface-inset">
        <p class="type-caption mb-3">Team 1</p>
        <div
          v-for="playerId in match.team1.playerIds"
          :key="playerId"
          class="flex items-center justify-between py-1"
        >
          <span class="type-body">{{ getPlayerName(playerId) }}</span>
          <SkillBadge :skill="getPlayerSkill(playerId)" />
        </div>
      </div>

      <div class="surface-inset">
        <p class="type-caption mb-3">Team 2</p>
        <div
          v-for="playerId in match.team2.playerIds"
          :key="playerId"
          class="flex items-center justify-between py-1"
        >
          <span class="type-body">{{ getPlayerName(playerId) }}</span>
          <SkillBadge :skill="getPlayerSkill(playerId)" />
        </div>
      </div>
    </div>

    <p v-if="match.reasoning" class="type-caption mt-4">
      {{ match.reasoning }}
    </p>
  </div>
</template>
