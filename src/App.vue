<script setup lang="ts">
/**
 * Root application component with navigation layout.
 * @component App
 */
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useSessionStore } from '@/shared/stores/sessionStore'
import AppNav from '@/shared/components/AppNav.vue'
import OfflineBanner from '@/shared/components/OfflineBanner.vue'
import Toast from 'primevue/toast'
import ConfirmDialog from 'primevue/confirmdialog'

const route = useRoute()
const sessionStore = useSessionStore()

const showNav = computed(() => route.name !== 'new-session')
const hasActiveSession = computed(() => sessionStore.isActive)
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <OfflineBanner v-if="!sessionStore.isOnline" />
    <AppNav v-if="showNav" :has-active-session="hasActiveSession" />
    <main class="flex-1 mx-auto w-full max-w-5xl px-4 py-8">
      <RouterView />
    </main>
    <Toast position="top-center" />
    <ConfirmDialog />
  </div>
</template>
