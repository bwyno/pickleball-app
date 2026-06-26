<script setup lang="ts">
/**
 * Player management view with table layout and import support.
 * @component PlayersView
 */
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore } from '@/shared/stores/sessionStore'
import SkillBadge from '@/shared/components/SkillBadge.vue'
import {
  ASSIGNABLE_SKILLS,
  SKILL_LABELS,
  requiresSkillAssignment,
  type AssignableSkillGroup,
} from '@/shared/types'
import { formatDuration } from '@/shared/utils/helpers'
import Dialog from 'primevue/dialog'
import Select from 'primevue/select'

const router = useRouter()
const sessionStore = useSessionStore()

const showAddDialog = ref(false)
const newName = ref('')

const showSkillColumn = computed(() =>
  sessionStore.session
    ? requiresSkillAssignment(sessionStore.session.balancingStrategy)
    : false,
)

const skillOptions = ASSIGNABLE_SKILLS.map((s) => ({
  label: SKILL_LABELS[s],
  value: s,
}))

function openAddDialog(): void {
  newName.value = ''
  showAddDialog.value = true
}

async function handleAddPlayer(): Promise<void> {
  if (!newName.value.trim()) return
  await sessionStore.addPlayer({ name: newName.value.trim() })
  showAddDialog.value = false
}

async function updateSkill(playerId: string, skill: AssignableSkillGroup): Promise<void> {
  await sessionStore.updatePlayer(playerId, { skillGroup: skill })
}

const statusLabel: Record<string, string> = {
  checked_in: 'Checked in',
  checked_out: 'Checked out',
  resting: 'Resting',
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="type-heading">Participants</h1>
        <p class="type-caption mt-1">
          {{ sessionStore.players.length }} total
          · {{ sessionStore.checkedInPlayers.length }} checked in
          · {{ sessionStore.restingPlayers.length }} resting
        </p>
      </div>
      <div class="flex gap-2">
        <button
          v-if="sessionStore.isDraft"
          class="btn-secondary"
          @click="router.push('/session/setup/import')"
        >
          Import list
        </button>
        <button class="btn-primary" :disabled="!sessionStore.session" @click="openAddDialog">
          Add player
        </button>
      </div>
    </header>

    <div v-if="sessionStore.players.length === 0" class="card empty-state">
      <h2 class="type-heading mb-2">Participant list</h2>
      <p class="type-caption mb-6">Import a list or add players one at a time.</p>
      <button
        v-if="sessionStore.isDraft"
        class="btn-primary"
        @click="router.push('/session/setup/import')"
      >
        Import participants
      </button>
    </div>

    <div v-else class="card overflow-x-auto" style="padding: var(--space-4)">
      <table class="data-table">
        <thead>
          <tr>
            <th>Name</th>
            <th v-if="showSkillColumn">Skill</th>
            <th>Status</th>
            <th class="text-center">GP</th>
            <th class="text-center">W</th>
            <th class="text-center">L</th>
            <th>Wait</th>
            <th />
          </tr>
        </thead>
        <tbody>
          <tr v-for="player in sessionStore.players" :key="player.playerId">
            <td class="whitespace-nowrap">{{ player.name }}</td>
            <td v-if="showSkillColumn">
              <Select
                v-if="sessionStore.needsSkillAssignment"
                :model-value="player.skillGroup === 'unassigned' ? null : player.skillGroup"
                :options="skillOptions"
                option-label="label"
                option-value="value"
                placeholder="Unassigned"
                class="w-40"
                @update:model-value="updateSkill(player.playerId, $event as AssignableSkillGroup)"
              />
              <SkillBadge v-else :skill="player.skillGroup" />
            </td>
            <td>
              <span class="type-caption">{{ statusLabel[player.checkInStatus] }}</span>
            </td>
            <td class="text-center">{{ player.gamesPlayed }}</td>
            <td class="text-center">{{ player.wins }}</td>
            <td class="text-center">{{ player.losses }}</td>
            <td class="whitespace-nowrap type-caption">{{ formatDuration(player.totalWaitingTimeMs) }}</td>
            <td>
              <div class="flex gap-1">
                <button
                  v-if="player.checkInStatus !== 'checked_in'"
                  class="btn-ghost btn-icon type-caption"
                  title="Check in"
                  @click="sessionStore.checkInPlayer(player.playerId)"
                >
                  In
                </button>
                <button
                  v-if="player.checkInStatus === 'checked_in'"
                  class="btn-ghost btn-icon type-caption"
                  title="Rest"
                  @click="sessionStore.restPlayer(player.playerId)"
                >
                  Rest
                </button>
                <button
                  v-if="player.checkInStatus === 'resting'"
                  class="btn-ghost btn-icon type-caption"
                  title="Return"
                  @click="sessionStore.returnFromRest(player.playerId)"
                >
                  Back
                </button>
                <button
                  v-if="player.checkInStatus === 'checked_in'"
                  class="btn-ghost btn-icon type-caption"
                  title="Check out"
                  @click="sessionStore.checkOutPlayer(player.playerId)"
                >
                  Out
                </button>
                <button
                  class="btn-ghost btn-icon type-caption"
                  title="Remove"
                  @click="sessionStore.removePlayer(player.playerId)"
                >
                  ×
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div
      v-if="sessionStore.isDraft && sessionStore.players.length > 0"
      class="card flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center"
    >
      <p class="type-caption">
        {{ sessionStore.players.length }} participants ready
        <template v-if="sessionStore.needsSkillAssignment">
          · {{ sessionStore.assignedSkillCount }}/{{ sessionStore.players.length }} skills assigned
        </template>
      </p>
      <div class="flex gap-2">
        <button
          v-if="sessionStore.needsSkillAssignment"
          class="btn-secondary"
          @click="router.push('/session/setup/skills')"
        >
          Assign skills
        </button>
        <button
          class="btn-primary"
          :disabled="!sessionStore.canActivateSession"
          @click="sessionStore.activateSession().then(() => router.push('/session'))"
        >
          Start session
        </button>
      </div>
    </div>

    <Dialog v-model:visible="showAddDialog" header="Add player" modal class="w-full max-w-md">
      <div class="space-y-4">
        <div>
          <label class="field-label">Name</label>
          <input
            v-model="newName"
            type="text"
            class="input-field"
            placeholder="Player name"
            @keyup.enter="handleAddPlayer"
          />
        </div>
        <button class="btn-primary w-full" @click="handleAddPlayer">
          Add player
        </button>
      </div>
    </Dialog>
  </div>
</template>
