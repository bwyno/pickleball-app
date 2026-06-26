# Pickleball Club Session Manager

A production-quality Progressive Web App for managing pickleball club sessions with fair, intelligent match scheduling.

## Features

- **Fair Match Scheduling** — 6 pluggable balancing algorithms minimize repeated partners/opponents, waiting time, and unfair court usage
- **Session Management** — Start, resume, and end sessions with full persistence across refreshes and device restarts
- **Player Management** — Check-in/out, rest area, fixed pairings, skill groups
- **Match Queue** — Current, next, and future matches with score entry
- **Scoreboard** — Sortable standings with schedule difficulty and PNG export
- **Offline First** — IndexedDB storage with automatic sync when back online
- **PWA** — Installable on mobile and desktop

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vue 3, TypeScript, Vite, Pinia, Vue Router |
| UI | Tailwind CSS v4, PrimeVue |
| Database | Supabase PostgreSQL + Realtime |
| Offline | IndexedDB (idb) |
| Deployment | Vercel (frontend), Supabase (database) |

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment variables (optional — works offline without Supabase)
cp .env.example .env

# Start development server
npm run dev

# Run tests
npm test

# Build for production
npm run build
```

## Environment Variables

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

The app works fully offline without Supabase. Cloud sync is enabled when credentials are configured.

## Database Setup

Apply the migration to your Supabase project:

```bash
supabase db push
```

Or run the SQL in `supabase/migrations/20250626000000_initial_schema.sql` via the Supabase dashboard.

## Architecture

```
src/
├── features/           # Feature-first modules
│   ├── session/        # Session lifecycle & dashboard
│   ├── matchmaking/    # Engine, strategies, match queue
│   ├── players/        # Player management
│   ├── scoreboard/     # Standings & export
│   └── settings/       # App configuration
├── shared/
│   ├── components/     # Reusable UI components
│   ├── stores/         # Pinia state management
│   ├── services/       # Supabase & IndexedDB
│   ├── types/          # TypeScript definitions
│   └── utils/          # Helpers, stats, difficulty
└── router/             # Lazy-loaded routes
```

### Matchmaking Engine

The engine uses the Strategy pattern for plug-and-play balancing algorithms:

- **Rotational** — Equal play time and court rotation
- **Skill Based** — Balanced teams by skill level
- **Balanced Rotation** — Optimal blend of fairness and skill balance
- **Random** — Random pairings with waiting time priority
- **Competitive** — Challenging matches with skill spread
- **Social** — Maximize partner variety

Add new strategies by extending `MatchmakingStrategy` and registering in `MatchmakingEngine`.

## Deployment

### Vercel (Frontend)

```bash
npm run build
# Deploy dist/ to Vercel
```

`vercel.json` is included with SPA rewrite rules.

### Supabase (Database)

1. Create a Supabase project
2. Apply migrations from `supabase/migrations/`
3. Set environment variables in Vercel

## Testing

```bash
npm test          # Run all tests
npm run test:watch  # Watch mode
```

Tests cover matchmaking algorithms, difficulty scoring, statistics updates, and edge cases.

## License

MIT
