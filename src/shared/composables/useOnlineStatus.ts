/**
 * Composable for tracking online/offline network status.
 * @module shared/composables/useOnlineStatus
 */

import { ref, onMounted, onUnmounted } from 'vue'

/**
 * Reactive online status with event listeners.
 * @returns Online status ref and manual check function
 * @example
 * const { isOnline } = useOnlineStatus()
 */
export function useOnlineStatus() {
  const isOnline = ref(navigator.onLine)

  function updateStatus(): void {
    isOnline.value = navigator.onLine
  }

  onMounted(() => {
    window.addEventListener('online', updateStatus)
    window.addEventListener('offline', updateStatus)
  })

  onUnmounted(() => {
    window.removeEventListener('online', updateStatus)
    window.removeEventListener('offline', updateStatus)
  })

  return { isOnline }
}
