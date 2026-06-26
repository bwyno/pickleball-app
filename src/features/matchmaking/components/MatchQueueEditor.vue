<script setup lang="ts">
/**
 * Draggable match queue editor for manual player swaps.
 * @component MatchQueueEditor
 */
import { ref, computed } from 'vue'
import { VueDraggable } from 'vue-draggable-plus'
import { useSessionStore } from '@/shared/stores/sessionStore'
import type { ProposedMatch } from '@/shared/types'
import SkillBadge from '@/shared/components/SkillBadge.vue'

const sessionStore = useSessionStore()

const editableMatch = ref<ProposedMatch | null>(null)
const playerSlots = ref<string[]>([])

const availablePlayers = computed(() =>
  sessionStore.checkedInPlayers.filter((p) => !playerSlots.value.includes(p.playerId)),
)

function loadCurrentMatch(): void {
  const current = sessionStore.matchQueue.current
  if (!current) return
  editableMatch.value = { ...current }
  playerSlots.value = [
    ...current.team1.playerIds,
    ...current.team2.playerIds,
  ]
}

function applyEdit(): void {
  if (!editableMatch.value || playerSlots.value.length !== 4) return

  const edited: ProposedMatch = {
    ...editableMatch.value,
    team1: { playerIds: [playerSlots.value[0], playerSlots.value[1]] },
    team2: { playerIds: [playerSlots.value[2], playerSlots.value[3]] },
  }

  sessionStore.updateQueueAfterEdit(edited)
  editableMatch.value = null
  playerSlots.value = []
}

function swapPlayer(slotIndex: number, newPlayerId: string): void {
  playerSlots.value[slotIndex] = newPlayerId
}

function getPlayerSkill(id: string) {
  return sessionStore.players.find((p) => p.playerId === id)?.skillGroup ?? 'beginner'
}

const slotLabels = ['Team 1, player 1', 'Team 1, player 2', 'Team 2, player 1', 'Team 2, player 2']
</script>

<template>
  <div v-if="sessionStore.matchQueue.current" class="card">
    <div class="mb-4 flex items-center justify-between">
      <h2 class="type-heading">Edit queue</h2>
      <button v-if="!editableMatch" class="btn-ghost type-caption" @click="loadCurrentMatch">
        Edit players
      </button>
    </div>

    <div v-if="editableMatch" class="space-y-4">
      <p class="type-caption">
        Drag to reorder or pick a replacement from the dropdown. The queue updates when you save.
      </p>

      <VueDraggable v-model="playerSlots" class="space-y-2">
        <div
          v-for="(playerId, idx) in playerSlots"
          :key="`${idx}-${playerId}`"
          class="surface-inset flex cursor-grab items-center gap-3 active:cursor-grabbing"
        >
          <div class="flex-1">
            <p class="type-caption">{{ slotLabels[idx] }}</p>
            <p class="type-body">{{ sessionStore.getPlayerName(playerId) }}</p>
          </div>
          <SkillBadge :skill="getPlayerSkill(playerId)" />
          <select
            class="input-field w-auto"
            style="min-width: 140px"
            :value="playerId"
            @change="swapPlayer(idx, ($event.target as HTMLSelectElement).value)"
          >
            <option :value="playerId">{{ sessionStore.getPlayerName(playerId) }}</option>
            <option v-for="p in availablePlayers" :key="p.playerId" :value="p.playerId">
              {{ p.name }}
            </option>
          </select>
        </div>
      </VueDraggable>

      <div class="flex gap-2">
        <button class="btn-primary flex-1" @click="applyEdit">
          Save changes
        </button>
        <button class="btn-secondary" @click="editableMatch = null">
          Cancel
        </button>
      </div>
    </div>

    <p v-else class="type-caption">
      Adjust the current match lineup before it starts.
    </p>
  </div>
</template>
