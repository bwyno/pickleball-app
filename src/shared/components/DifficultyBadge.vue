<script setup lang="ts">
/**
 * Difficulty level badge component.
 * @component DifficultyBadge
 */
import type { DifficultyLevel } from '@/shared/types'
import { getDifficultyLabel } from '@/shared/utils/difficulty'

defineProps<{
  level: DifficultyLevel
}>()

const badgeClass: Record<DifficultyLevel, string> = {
  easy: 'badge-easy',
  balanced: 'badge-balanced',
  hard: 'badge-hard',
}
</script>

<template>
  <span :class="['badge', badgeClass[level]]">
    {{ getDifficultyLabel(level) }}
  </span>
</template>
