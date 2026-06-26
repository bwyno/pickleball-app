/**
 * IndexedDB offline storage service using idb library.
 * Provides local persistence and sync queue for offline operation.
 * @module shared/services/offlineStorage
 */

import { openDB, type IDBPDatabase } from 'idb'
import { toRaw } from 'vue'
import type { Session, SessionPlayer, Match, FixedPair } from '@/shared/types'
import { deepClone } from '@/shared/utils/helpers'

/**
 * Strip Vue reactivity and produce a structured-cloneable plain object for IndexedDB.
 * IndexedDB uses the structured clone algorithm, which rejects Proxy objects.
 * @param value - Reactive or plain value to persist
 * @returns Plain JSON-serializable copy
 */
function toStorable<T>(value: T): T {
  return deepClone(toRaw(value))
}

const DB_NAME = 'pickleball-offline'
const DB_VERSION = 1

interface OfflineDB {
  sessions: Session
  session_players: SessionPlayer
  matches: Match
  fixed_pairs: FixedPair
  sync_queue: SyncQueueItem
}

interface SyncQueueItem {
  id: string
  table: string
  operation: 'insert' | 'update' | 'delete'
  payload: Record<string, unknown>
  createdAt: string
}

let dbInstance: IDBPDatabase<OfflineDB> | null = null

/**
 * Open or get the IndexedDB instance.
 * @returns Database instance
 */
export async function getDB(): Promise<IDBPDatabase<OfflineDB>> {
  if (dbInstance) return dbInstance

  dbInstance = await openDB<OfflineDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('sessions')) {
        db.createObjectStore('sessions', { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains('session_players')) {
        const store = db.createObjectStore('session_players', { keyPath: 'id' })
        store.createIndex('sessionId', 'sessionId')
      }
      if (!db.objectStoreNames.contains('matches')) {
        const store = db.createObjectStore('matches', { keyPath: 'id' })
        store.createIndex('sessionId', 'sessionId')
      }
      if (!db.objectStoreNames.contains('fixed_pairs')) {
        const store = db.createObjectStore('fixed_pairs', { keyPath: 'id' })
        store.createIndex('sessionId', 'sessionId')
      }
      if (!db.objectStoreNames.contains('sync_queue')) {
        db.createObjectStore('sync_queue', { keyPath: 'id' })
      }
    },
  })

  return dbInstance
}

/**
 * Save a session to local storage.
 * @param session - Session to persist
 */
export async function saveSessionLocal(session: Session): Promise<void> {
  const db = await getDB()
  await db.put('sessions', toStorable(session))
}

/**
 * Get active session from local storage.
 * @returns Active session or undefined
 */
export async function getActiveSessionLocal(): Promise<Session | undefined> {
  const db = await getDB()
  const all = await db.getAll('sessions')
  return all.find((s) => s.status === 'active' || s.status === 'paused' || s.status === 'draft')
}

/**
 * Get all sessions from local storage.
 * @returns All stored sessions
 */
export async function getAllSessionsLocal(): Promise<Session[]> {
  const db = await getDB()
  return db.getAll('sessions')
}

/**
 * Save session players locally.
 * @param players - Players to persist
 */
export async function savePlayersLocal(players: SessionPlayer[]): Promise<void> {
  const db = await getDB()
  const tx = db.transaction('session_players', 'readwrite')
  for (const player of players) {
    await tx.store.put(toStorable(player))
  }
  await tx.done
}

/**
 * Get players for a session from local storage.
 * @param sessionId - Session ID
 * @returns Session players
 */
export async function getPlayersLocal(sessionId: string): Promise<SessionPlayer[]> {
  const db = await getDB()
  return db.getAllFromIndex('session_players', 'sessionId', sessionId)
}

/**
 * Save matches locally.
 * @param matches - Matches to persist
 */
export async function saveMatchesLocal(matches: Match[]): Promise<void> {
  const db = await getDB()
  const tx = db.transaction('matches', 'readwrite')
  for (const match of matches) {
    await tx.store.put(toStorable(match))
  }
  await tx.done
}

/**
 * Get matches for a session from local storage.
 * @param sessionId - Session ID
 * @returns Session matches
 */
export async function getMatchesLocal(sessionId: string): Promise<Match[]> {
  const db = await getDB()
  return db.getAllFromIndex('matches', 'sessionId', sessionId)
}

/**
 * Save fixed pairs locally.
 * @param pairs - Fixed pairs to persist
 */
export async function saveFixedPairsLocal(pairs: FixedPair[]): Promise<void> {
  const db = await getDB()
  const tx = db.transaction('fixed_pairs', 'readwrite')
  for (const pair of pairs) {
    await tx.store.put(toStorable(pair))
  }
  await tx.done
}

/**
 * Get fixed pairs for a session.
 * @param sessionId - Session ID
 * @returns Fixed pairs
 */
export async function getFixedPairsLocal(sessionId: string): Promise<FixedPair[]> {
  const db = await getDB()
  return db.getAllFromIndex('fixed_pairs', 'sessionId', sessionId)
}

/**
 * Add an operation to the sync queue for later upload.
 * @param table - Target table name
 * @param operation - CRUD operation type
 * @param payload - Data payload
 */
export async function enqueueSync(
  table: string,
  operation: SyncQueueItem['operation'],
  payload: Record<string, unknown>,
): Promise<void> {
  const db = await getDB()
  await db.put('sync_queue', toStorable({
    id: crypto.randomUUID(),
    table,
    operation,
    payload,
    createdAt: new Date().toISOString(),
  }))
}

/**
 * Get all pending sync queue items.
 * @returns Pending sync items
 */
export async function getSyncQueue(): Promise<SyncQueueItem[]> {
  const db = await getDB()
  return db.getAll('sync_queue')
}

/**
 * Clear processed sync queue items.
 * @param ids - IDs to remove
 */
export async function clearSyncQueue(ids: string[]): Promise<void> {
  const db = await getDB()
  const tx = db.transaction('sync_queue', 'readwrite')
  for (const id of ids) {
    await tx.store.delete(id)
  }
  await tx.done
}

/**
 * Clear all local data (for session end).
 */
export async function clearLocalData(): Promise<void> {
  const db = await getDB()
  const stores = ['sessions', 'session_players', 'matches', 'fixed_pairs'] as const
  for (const store of stores) {
    await db.clear(store)
  }
}
