<script setup lang="ts">
/**
 * Score entry dialog for completing a match.
 * @component ScoreEntryDialog
 */
import { ref } from 'vue'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import SelectButton from 'primevue/selectbutton'

defineProps<{
  visible: boolean
  team1Names: string
  team2Names: string
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  submit: [winningTeam: 1 | 2, score1: number, score2: number]
}>()

const winningTeam = ref<1 | 2>(1)
const scoreTeam1 = ref(11)
const scoreTeam2 = ref(0)

const teamOptions = [
  { label: 'Team 1', value: 1 },
  { label: 'Team 2', value: 2 },
]

function handleSubmit(): void {
  emit('submit', winningTeam.value, scoreTeam1.value, scoreTeam2.value)
  emit('update:visible', false)
}
</script>

<template>
  <Dialog
    :visible="visible"
    header="Record score"
    modal
    class="w-full max-w-md"
    @update:visible="emit('update:visible', $event)"
  >
    <div class="space-y-6">
      <div>
        <label class="field-label">Winning team</label>
        <SelectButton
          v-model="winningTeam"
          :options="teamOptions"
          option-label="label"
          option-value="value"
        />
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="field-label">{{ team1Names }}</label>
          <InputNumber v-model="scoreTeam1" :min="0" :max="21" class="w-full" />
        </div>
        <div>
          <label class="field-label">{{ team2Names }}</label>
          <InputNumber v-model="scoreTeam2" :min="0" :max="21" class="w-full" />
        </div>
      </div>

      <button class="btn-primary w-full" @click="handleSubmit">
        Save score
      </button>
    </div>
  </Dialog>
</template>
