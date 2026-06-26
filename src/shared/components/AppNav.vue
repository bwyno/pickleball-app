<script setup lang="ts">
/**
 * Main navigation bar component.
 * @component AppNav
 */
defineProps<{
  hasActiveSession: boolean
}>()

const navItems = [
  { to: '/', label: 'Dashboard' },
  { to: '/session', label: 'Session' },
  { to: '/players', label: 'Participants' },
  { to: '/matches', label: 'Matches' },
  { to: '/scoreboard', label: 'Scoreboard' },
  { to: '/settings', label: 'Settings' },
]
</script>

<template>
  <nav class="nav-bar" aria-label="Main navigation">
    <div class="mx-auto max-w-5xl px-4">
      <div class="flex h-14 items-center justify-between gap-4">
        <RouterLink to="/" class="type-heading no-underline text-[var(--color-text-primary)]">
          Pickleball club
        </RouterLink>

        <div class="hidden items-center gap-1 md:flex">
          <RouterLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="nav-link"
          >
            {{ item.label }}
          </RouterLink>
        </div>

        <span v-if="hasActiveSession" class="badge badge-success">
          Live
        </span>
      </div>

      <div class="flex gap-1 overflow-x-auto pb-3 md:hidden">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="nav-link shrink-0"
        >
          {{ item.label }}
        </RouterLink>
      </div>
    </div>
  </nav>
</template>
