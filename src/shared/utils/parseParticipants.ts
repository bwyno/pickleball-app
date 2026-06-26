/**
 * Participant list parsing utilities for import workflow.
 * @module shared/utils/parseParticipants
 */

import type { ImportPreviewPlayer, ParseParticipantsResult } from '@/shared/types'
import { generateId } from './helpers'

/** Matches headers like "Participants (20)" */
const HEADER_PATTERN = /^participants\s*\(\s*\d+\s*\)\s*$/i

/** Matches numbered lines like "1. Alice" or "12) Bob" */
const NUMBERED_LINE_PATTERN = /^\s*\d+[\.\)]\s*(.+)$/

/**
 * Extract a participant name from a single line of pasted text.
 * @param line - Raw line from pasted text
 * @returns Extracted name or null if line should be skipped
 */
export function extractNameFromLine(line: string): string | null {
  const trimmed = line.trim()
  if (!trimmed) return null
  if (HEADER_PATTERN.test(trimmed)) return null

  const numberedMatch = trimmed.match(NUMBERED_LINE_PATTERN)
  if (numberedMatch) {
    return numberedMatch[1].trim()
  }

  return trimmed
}

/**
 * Find duplicate names in a list (case-insensitive comparison).
 * @param names - List of participant names
 * @returns Names that appear more than once
 */
export function findDuplicateNames(names: string[]): string[] {
  const seen = new Map<string, string>()
  const duplicates = new Set<string>()

  for (const name of names) {
    const key = name.toLowerCase()
    if (seen.has(key)) {
      duplicates.add(seen.get(key)!)
      duplicates.add(name)
    } else {
      seen.set(key, name)
    }
  }

  return Array.from(duplicates)
}

/**
 * Parse a pasted participant list into preview rows.
 * Ignores blank lines, headers, and numbering prefixes.
 * @param text - Raw pasted text from Messenger, WhatsApp, etc.
 * @returns Parsed preview players with duplicate flags
 * @example
 * const result = parseParticipantList(pasteText)
 * // result.players → [{ id, name: "Fiona", isDuplicate: false }, ...]
 */
export function parseParticipantList(text: string): ParseParticipantsResult {
  const lines = text.split(/\r?\n/)
  const names: string[] = []
  let ignoredLines = 0

  for (const line of lines) {
    const name = extractNameFromLine(line)
    if (!name) {
      if (line.trim()) ignoredLines++
      continue
    }
    names.push(name)
  }

  const duplicateNames = findDuplicateNames(names)
  const duplicateKeys = new Set(duplicateNames.map((n) => n.toLowerCase()))
  const seen = new Set<string>()

  const players: ImportPreviewPlayer[] = names.map((name) => {
    const key = name.toLowerCase()
    const isDuplicate = duplicateKeys.has(key) && seen.has(key)
    seen.add(key)
    return {
      id: generateId(),
      name,
      isDuplicate,
    }
  })

  return { players, duplicateNames, ignoredLines }
}

/**
 * Remove exact duplicate preview rows, keeping the first occurrence.
 * @param players - Preview player list
 * @returns Deduplicated list
 */
export function deduplicatePreviewPlayers(players: ImportPreviewPlayer[]): ImportPreviewPlayer[] {
  const seen = new Set<string>()
  return players.filter((p) => {
    const key = p.name.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
