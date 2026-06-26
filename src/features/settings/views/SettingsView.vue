<script setup lang="ts">
/**
 * Application settings view.
 * @component SettingsView
 */
import { ref } from 'vue'
import { isSupabaseConfigured } from '@/shared/services/supabase'

const supabaseConnected = ref(isSupabaseConfigured())
const appVersion = '1.0.0'
</script>

<template>
  <div class="page mx-auto max-w-xl">
    <header>
      <h1 class="type-heading">Settings</h1>
      <p class="type-caption mt-1">Connection and app info</p>
    </header>

    <div class="card space-y-4">
      <h2 class="type-heading">Connection</h2>
      <div class="flex items-center justify-between py-2">
        <div>
          <p class="type-body">Supabase</p>
          <p class="type-caption">Cloud database sync</p>
        </div>
        <span :class="['badge', supabaseConnected ? 'badge-success' : 'badge-warning']">
          {{ supabaseConnected ? 'Connected' : 'Offline only' }}
        </span>
      </div>
      <p v-if="!supabaseConnected" class="type-caption">
        Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to
        <code>.env</code> to enable cloud sync.
      </p>
    </div>

    <div class="card space-y-3">
      <h2 class="type-heading">About</h2>
      <p class="type-caption">Version {{ appVersion }}</p>
      <p class="type-caption">Offline-first PWA with 6 balancing strategies</p>
    </div>
  </div>
</template>
