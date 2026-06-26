<script setup lang="ts">
/**
 * Participant import view — paste, preview, edit, and confirm import.
 * @component ImportParticipantsView
 */
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore } from '@/shared/stores/sessionStore'
import {
  parseParticipantList,
  deduplicatePreviewPlayers,
} from '@/shared/utils/parseParticipants'
import type { ImportPreviewPlayer } from '@/shared/types'
import Dialog from 'primevue/dialog'

const router = useRouter()
const sessionStore = useSessionStore()

const pasteText = ref('')
const previewPlayers = ref<ImportPreviewPlayer[]>([])
const duplicateNames = ref<string[]>([])
const showDuplicateDialog = ref(false)
const isImporting = ref(false)
const step = ref<'paste' | 'preview' | 'imported'>('paste')

const totalCount = computed(() => previewPlayers.value.length)
const hasPreview = computed(() => previewPlayers.value.length > 0)
const importedCount = computed(() => sessionStore.players.length)

watch(pasteText, (text) => {
  if (!text.trim()) {
    previewPlayers.value = []
    duplicateNames.value = []
    return
  }
  const result = parseParticipantList(text)
  previewPlayers.value = result.players
  duplicateNames.value = result.duplicateNames
})

function handleParse(): void {
  if (!pasteText.value.trim()) return
  const result = parseParticipantList(pasteText.value)
  previewPlayers.value = result.players
  duplicateNames.value = result.duplicateNames
  step.value = 'preview'

  if (result.duplicateNames.length > 0) {
    showDuplicateDialog.value = true
  }
}

function removePreviewPlayer(id: string): void {
  previewPlayers.value = previewPlayers.value.filter((p) => p.id !== id)
}

function updatePreviewName(id: string, name: string): void {
  const player = previewPlayers.value.find((p) => p.id === id)
  if (player) player.name = name
}

function handleRemoveDuplicates(): void {
  previewPlayers.value = deduplicatePreviewPlayers(previewPlayers.value)
  duplicateNames.value = []
  showDuplicateDialog.value = false
}

function handleKeepDuplicates(): void {
  showDuplicateDialog.value = false
}

async function confirmImport(): Promise<void> {
  if (previewPlayers.value.length === 0) return
  isImporting.value = true
  try {
    const names = previewPlayers.value.map((p) => p.name.trim()).filter(Boolean)
    await sessionStore.importPlayers(names)
    step.value = 'imported'
  } finally {
    isImporting.value = false
  }
}

async function handleStartSession(): Promise<void> {
  await sessionStore.activateSession()
  router.push('/session')
}

function goToSkillAssignment(): void {
  router.push('/session/setup/skills')
}

function skipToManualAdd(): void {
  router.push('/players')
}
</script>

<template>
  <div class="page mx-auto max-w-2xl">
    <header>
      <h1 class="type-heading">Import participants</h1>
      <p class="type-caption mt-1">
        Paste a list from Messenger, WhatsApp, Facebook, or Notes.
      </p>
    </header>

    <div class="step-indicator">
      <span :class="{ 'is-active': step === 'paste' }">1. Paste</span>
      <span aria-hidden="true">·</span>
      <span :class="{ 'is-active': step === 'preview' }">2. Preview</span>
      <span aria-hidden="true">·</span>
      <span :class="{ 'is-active': step === 'imported' }">3. Confirm</span>
      <template v-if="sessionStore.needsSkillAssignment">
        <span aria-hidden="true">·</span>
        <span>4. Assign skills</span>
      </template>
    </div>

    <div v-if="step !== 'imported'" class="card space-y-4">
      <label for="paste-area" class="field-label">Participant list</label>
      <textarea
        id="paste-area"
        v-model="pasteText"
        class="input-field min-h-[200px] font-mono"
        style="font-size: var(--font-size-caption)"
        placeholder="Participants (20)

1. elladayle
2. Fiona
3. Dave"
      />
      <p class="type-caption">
        Numbering and headers are stripped automatically. Text in parentheses is kept.
      </p>

      <button
        class="btn-primary"
        :disabled="!pasteText.trim()"
        @click="handleParse"
      >
        Preview list
      </button>
    </div>

    <div v-if="hasPreview && step !== 'imported'" class="card space-y-4">
      <div class="flex items-center justify-between gap-4">
        <h2 class="type-heading">
          Preview
          <span class="type-caption ml-2">{{ totalCount }} participants</span>
        </h2>
        <button
          v-if="duplicateNames.length > 0"
          class="btn-ghost type-caption"
          @click="showDuplicateDialog = true"
        >
          {{ duplicateNames.length }} duplicate names
        </button>
      </div>

      <div class="max-h-[360px] space-y-2 overflow-y-auto">
        <div
          v-for="(player, idx) in previewPlayers"
          :key="player.id"
          class="surface-inset flex items-center gap-3"
        >
          <span class="type-caption w-6 text-right">{{ idx + 1 }}</span>
          <input
            :value="player.name"
            class="input-field flex-1"
            @input="updatePreviewName(player.id, ($event.target as HTMLInputElement).value)"
          />
          <span v-if="player.isDuplicate" class="badge badge-warning">Duplicate</span>
          <button
            class="btn-ghost btn-icon"
            aria-label="Remove participant"
            @click="removePreviewPlayer(player.id)"
          >
            ×
          </button>
        </div>
      </div>

      <div class="flex flex-col gap-3 sm:flex-row">
        <button
          class="btn-primary flex-1"
          :disabled="totalCount === 0 || isImporting"
          @click="confirmImport"
        >
          {{ isImporting ? 'Importing…' : `Import ${totalCount} participants` }}
        </button>
        <button class="btn-secondary" @click="step = 'paste'; previewPlayers = []">
          Back
        </button>
      </div>
    </div>

    <div v-if="step === 'imported'" class="card empty-state">
      <h2 class="type-heading mb-2">{{ importedCount }} participants imported</h2>
      <p class="type-caption mb-6">Everyone is checked in and ready to play.</p>

      <div class="flex flex-col gap-3 sm:flex-row sm:justify-center">
        <button
          v-if="sessionStore.needsSkillAssignment"
          class="btn-primary"
          @click="goToSkillAssignment"
        >
          Assign skill levels
        </button>
        <button
          v-else
          class="btn-primary"
          :disabled="!sessionStore.canActivateSession"
          @click="handleStartSession"
        >
          Start session
        </button>
        <button class="btn-secondary" @click="skipToManualAdd">
          Edit participants
        </button>
      </div>

      <p v-if="!sessionStore.needsSkillAssignment && importedCount < 4" class="type-caption mt-4">
        You need at least 4 participants to start a session.
      </p>
    </div>

    <Dialog
      v-model:visible="showDuplicateDialog"
      header="Duplicate names"
      modal
      class="w-full max-w-md"
    >
      <p class="type-body text-secondary mb-4">
        These names appear more than once. Keep both only if they are different people.
      </p>
      <ul class="mb-6 space-y-1">
        <li v-for="name in duplicateNames" :key="name" class="type-body">
          {{ name }}
        </li>
      </ul>
      <div class="flex gap-3">
        <button class="btn-primary flex-1" @click="handleKeepDuplicates">
          Keep all
        </button>
        <button class="btn-secondary flex-1" @click="handleRemoveDuplicates">
          Remove duplicates
        </button>
      </div>
    </Dialog>
  </div>
</template>
