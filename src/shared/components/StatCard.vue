<script setup lang="ts">
/**
 * Reusable stat card for dashboard metrics.
 * @component StatCard
 */
defineProps<{
  label: string
  value: string | number
}>()
</script>

<template>
  <div class="card" style="padding: var(--space-6)">
    <p class="type-caption">{{ label }}</p>
    <p class="stat-value mt-2">{{ value }}</p>
  </div>
</template>
