<script setup lang="ts">
/**
 * Skill group badge component.
 * @component SkillBadge
 */
import type { SkillGroup } from '@/shared/types'
import { SKILL_LABELS } from '@/shared/types'

defineProps<{
  skill: SkillGroup
}>()

const badgeClass: Record<SkillGroup, string> = {
  unassigned: 'badge-unassigned',
  beginner: 'badge-beginner',
  lower_intermediate: 'badge-lower-intermediate',
  intermediate: 'badge-intermediate',
  upper_intermediate: 'badge-upper-intermediate',
  advanced: 'badge-advanced',
}
</script>

<template>
  <span :class="['badge', badgeClass[skill]]">
    {{ SKILL_LABELS[skill] }}
  </span>
</template>
