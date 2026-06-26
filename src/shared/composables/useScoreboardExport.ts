/**
 * Composable for scoreboard PNG export.
 * @module shared/composables/useScoreboardExport
 */

import { ref } from 'vue'
import html2canvas from 'html2canvas'

/**
 * Export a DOM element as a PNG image download.
 * @returns Export function and loading state
 * @example
 * const { exportPng, isExporting } = useScoreboardExport()
 * await exportPng(scoreboardRef.value, 'scoreboard.png')
 */
export function useScoreboardExport() {
  const isExporting = ref(false)

  /**
   * Capture element and trigger PNG download.
   * @param element - DOM element to capture
   * @param filename - Download filename
   */
  async function exportPng(element: HTMLElement, filename: string): Promise<void> {
    isExporting.value = true
    try {
      const canvas = await html2canvas(element, {
        backgroundColor: '#faf8f3',
        scale: 2,
      })
      const link = document.createElement('a')
      link.download = filename
      link.href = canvas.toDataURL('image/png')
      link.click()
    } finally {
      isExporting.value = false
    }
  }

  return { exportPng, isExporting }
}
