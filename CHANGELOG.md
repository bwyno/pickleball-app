# Changelog

All notable changes to the Pickleball Club Session Manager are documented here.

## [1.1.0] - 2025-06-26

### Feature: Participant Import & Skill Assignment Workflow

**Reason:** Fast bulk import from Messenger/WhatsApp with optional skill assignment for skill-based strategy.

**Files Modified:**
- `src/shared/utils/parseParticipants.ts` — paste parser with header/number stripping
- `src/features/players/views/ImportParticipantsView.vue` — import preview & confirm
- `src/features/players/views/AssignSkillLevelsView.vue` — bulk/drag/drop skill assignment
- `src/features/players/views/PlayersView.vue` — table layout, import button
- `src/shared/types/index.ts` — 5 skill levels + unassigned
- `src/shared/stores/sessionStore.ts` — draft session, importPlayers, activateSession
- `supabase/migrations/20250626100000_expand_skill_groups.sql`

**Migration Notes:** Apply new migration for expanded skill_group values

**Breaking Changes:** SkillGroup type expanded (backward compatible with beginner/intermediate/advanced)

## [1.0.1] - 2025-06-26

### Fix: IndexedDB DataCloneError on session save

**Reason:** Pinia/Vue reactive Proxy objects cannot be stored via IndexedDB's structured clone algorithm.

**Files Modified:**
- `src/shared/services/offlineStorage.ts` — strip reactivity with `toRaw` + `deepClone` before all `put` operations

**Migration Notes:** None

**Breaking Changes:** None

## [1.0.0] - 2025-06-26

### Feature: Initial Release

**Reason:** Production-ready pickleball club session manager with fair match scheduling.

**Files Modified:**
- Complete application scaffold (Vue 3 + TypeScript + Vite)
- `src/features/` — feature-first architecture (session, matchmaking, players, scoreboard, settings)
- `src/shared/` — shared components, stores, services, types, utils
- `src/features/matchmaking/engine/` — pluggable matchmaking engine
- `src/features/matchmaking/strategies/` — 6 balancing strategies
- `supabase/migrations/20250626000000_initial_schema.sql` — normalized database schema
- `tests/` — unit tests for matchmaking, difficulty, stats, helpers

**Migration Notes:**
- Run `supabase db push` or apply migration `20250626000000_initial_schema.sql`
- Copy `.env.example` to `.env` and set Supabase credentials (optional for offline mode)

**Breaking Changes:** None (initial release)

### Features Included

- Session lifecycle (start, resume, end) with persistence
- Session configuration (courts, match length, balancing strategy)
- Player management (add, remove, check-in/out, rest area)
- Fixed partner pairings
- Matchmaking engine with 6 strategies (Rotational, Skill Based, Balanced Rotation, Random, Competitive, Social)
- Match queue (current, next, future)
- Score entry and automatic statistics updates
- Schedule difficulty scoring (Easy, Balanced, Hard)
- Sortable scoreboard with PNG export
- Dashboard with live session overview
- PWA support with offline IndexedDB storage
- Supabase PostgreSQL integration with Realtime
- Forest green / cream theme with accessibility-first design
