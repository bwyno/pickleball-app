<script setup lang="ts">
/**
 * Skill level assignment view for skill-based balancing strategy.
 * @component AssignSkillLevelsView
 */
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { VueDraggable } from 'vue-draggable-plus'
import { useSessionStore } from '@/shared/stores/sessionStore'
import {
  ASSIGNABLE_SKILLS,
  SKILL_LABELS,
  type AssignableSkillGroup,
  type SkillGroup,
} from '@/shared/types'
import SkillBadge from '@/shared/components/SkillBadge.vue'
import Select from 'primevue/select'

const router = useRouter()
const sessionStore = useSessionStore()

const searchQuery = ref('')
const selectedIds = ref<Set<string>>(new Set())
const bulkSkill = ref<AssignableSkillGroup>('intermediate')
const isStarting = ref(false)

const columns = ref<Record<AssignableSkillGroup, { playerId: string; name: string }[]>>({
  beginner: [],
  lower_intermediate: [],
  intermediate: [],
  upper_intermediate: [],
  advanced: [],
})

const unassignedList = ref<{ playerId: string; name: string }[]>([])

function initColumns(): void {
  for (const skill of ASSIGNABLE_SKILLS) {
    columns.value[skill] = []
  }
  unassignedList.value = []

  for (const player of sessionStore.players) {
    const entry = { playerId: player.playerId, name: player.name }
    if (player.skillGroup === 'unassigned') {
      unassignedList.value.push(entry)
    } else if (ASSIGNABLE_SKILLS.includes(player.skillGroup as AssignableSkillGroup)) {
      columns.value[player.skillGroup as AssignableSkillGroup].push(entry)
    }
  }
}

initColumns()

const totalPlayers = computed(() => sessionStore.players.length)
const assignedCount = computed(() =>
  ASSIGNABLE_SKILLS.reduce((sum, skill) => sum + columns.value[skill].length, 0),
)
const progressPercent = computed(() =>
  totalPlayers.value > 0 ? Math.round((assignedCount.value / totalPlayers.value) * 100) : 0,
)

const allSelected = computed({
  get: () => selectedIds.value.size === unassignedList.value.length && unassignedList.value.length > 0,
  set: (val: boolean) => {
    if (val) {
      selectedIds.value = new Set(unassignedList.value.map((p) => p.playerId))
    } else {
      selectedIds.value = new Set()
    }
  },
})

function toggleSelect(playerId: string): void {
  const next = new Set(selectedIds.value)
  if (next.has(playerId)) next.delete(playerId)
  else next.add(playerId)
  selectedIds.value = next
}

async function applyBulkSkill(): Promise<void> {
  if (selectedIds.value.size === 0) return
  const ids = Array.from(selectedIds.value)

  for (const id of ids) {
    const idx = unassignedList.value.findIndex((p) => p.playerId === id)
    if (idx !== -1) {
      const [player] = unassignedList.value.splice(idx, 1)
      columns.value[bulkSkill.value].push(player)
    }
  }

  await sessionStore.bulkAssignSkill(ids, bulkSkill.value)
  selectedIds.value = new Set()
}

async function assignViaDropdown(playerId: string, skill: AssignableSkillGroup): Promise<void> {
  const idx = unassignedList.value.findIndex((p) => p.playerId === playerId)
  if (idx !== -1) {
    const [player] = unassignedList.value.splice(idx, 1)
    columns.value[skill].push(player)
    await sessionStore.bulkAssignSkill([playerId], skill)
  }
}

async function syncAssignments(): Promise<void> {
  const assignments: { playerId: string; skillGroup: SkillGroup }[] = []

  for (const skill of ASSIGNABLE_SKILLS) {
    for (const p of columns.value[skill]) {
      assignments.push({ playerId: p.playerId, skillGroup: skill })
    }
  }
  for (const p of unassignedList.value) {
    assignments.push({ playerId: p.playerId, skillGroup: 'unassigned' })
  }

  await sessionStore.syncPlayerSkills(assignments)
}

async function onColumnChange(): Promise<void> {
  await syncAssignments()
}

async function handleStartSession(): Promise<void> {
  isStarting.value = true
  try {
    await sessionStore.activateSession()
    router.push('/session')
  } finally {
    isStarting.value = false
  }
}

const skillOptions = ASSIGNABLE_SKILLS.map((s) => ({
  label: SKILL_LABELS[s],
  value: s,
}))
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="type-heading">Assign skill levels</h1>
        <p class="type-caption mt-1">
          Every participant needs a level before the session can start.
        </p>
      </div>
      <button
        class="btn-primary shrink-0"
        :disabled="!sessionStore.canActivateSession || isStarting"
        @click="handleStartSession"
      >
        {{ isStarting ? 'Starting…' : 'Start session' }}
      </button>
    </header>

    <div class="card">
      <div class="mb-3 flex items-center justify-between">
        <span class="type-caption">Assigned skills</span>
        <span class="type-caption">{{ assignedCount }} / {{ totalPlayers }}</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" :style="{ width: `${progressPercent}%` }" />
      </div>
    </div>

    <div class="card space-y-4">
      <div class="flex flex-col gap-3 sm:flex-row">
        <input
          v-model="searchQuery"
          type="search"
          class="input-field flex-1"
          placeholder="Search by name"
        />
        <div class="flex items-center gap-2">
          <Select
            v-model="bulkSkill"
            :options="skillOptions"
            option-label="label"
            option-value="value"
            class="w-44"
          />
          <button
            class="btn-secondary whitespace-nowrap"
            :disabled="selectedIds.size === 0"
            @click="applyBulkSkill"
          >
            Assign selected
          </button>
        </div>
      </div>

      <div v-if="unassignedList.length > 0">
        <div class="mb-3 flex items-center gap-2">
          <input id="select-all" v-model="allSelected" type="checkbox" />
          <label for="select-all" class="type-caption">
            Unassigned ({{ unassignedList.length }})
          </label>
        </div>

        <VueDraggable
          v-model="unassignedList"
          group="skills"
          class="max-h-[280px] space-y-2 overflow-y-auto"
          @change="onColumnChange"
        >
          <div
            v-for="player in unassignedList"
            v-show="!searchQuery.trim() || player.name.toLowerCase().includes(searchQuery.toLowerCase())"
            :key="player.playerId"
            class="surface-inset flex cursor-grab items-center gap-3 active:cursor-grabbing"
          >
            <input
              type="checkbox"
              :checked="selectedIds.has(player.playerId)"
              @change="toggleSelect(player.playerId)"
            />
            <span class="type-body flex-1">{{ player.name }}</span>
            <SkillBadge skill="unassigned" />
            <Select
              :model-value="null"
              :options="skillOptions"
              option-label="label"
              option-value="value"
              placeholder="Assign…"
              class="w-40"
              @update:model-value="assignViaDropdown(player.playerId, $event as AssignableSkillGroup)"
            />
          </div>
        </VueDraggable>
      </div>

      <p v-else class="type-caption py-4 text-center">
        All participants have a skill level assigned.
      </p>
    </div>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <div v-for="skill in ASSIGNABLE_SKILLS" :key="skill" class="card" style="padding: var(--space-4)">
        <div class="mb-3 flex items-center gap-2">
          <SkillBadge :skill="skill" />
          <span class="type-caption">({{ columns[skill].length }})</span>
        </div>

        <VueDraggable
          v-model="columns[skill]"
          group="skills"
          class="min-h-[100px] space-y-2"
          @add="onColumnChange"
          @update="onColumnChange"
          @remove="onColumnChange"
        >
          <div
            v-for="player in columns[skill]"
            :key="player.playerId"
            class="surface-inset type-body cursor-grab py-2 active:cursor-grabbing"
          >
            {{ player.name }}
          </div>
        </VueDraggable>

        <p v-if="columns[skill].length === 0" class="type-caption py-6 text-center">
          Drop participants here
        </p>
      </div>
    </div>
  </div>
</template>
