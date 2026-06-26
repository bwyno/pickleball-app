<script setup lang="ts">
/**
 * Offline status banner shown when network is unavailable.
 * @component OfflineBanner
 */
</script>

<template>
  <div
    class="type-caption text-center py-2 px-4"
    style="background: var(--color-warning-bg); color: var(--color-warning-text)"
    role="alert"
  >
    You're offline. Changes will sync when you're back online.
  </div>
</template>
