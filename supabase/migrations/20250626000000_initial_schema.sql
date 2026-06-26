-- Pickleball Club Session Manager Database Schema
-- Migration: initial_schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Balancing algorithms reference table
CREATE TABLE algorithms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Sessions table
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  date DATE NOT NULL,
  court_count INTEGER NOT NULL DEFAULT 2 CHECK (court_count >= 1 AND court_count <= 12),
  estimated_length_minutes INTEGER NOT NULL DEFAULT 120,
  match_length_minutes INTEGER NOT NULL DEFAULT 15,
  player_count INTEGER NOT NULL DEFAULT 12,
  balancing_strategy TEXT NOT NULL DEFAULT 'balanced_rotation',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'ended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ
);

-- Players (club-wide registry)
CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  skill_group TEXT NOT NULL DEFAULT 'intermediate' CHECK (skill_group IN ('beginner', 'intermediate', 'advanced')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Session players (per-session state and stats)
CREATE TABLE session_players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  player_id UUID NOT NULL,
  name TEXT NOT NULL,
  skill_group TEXT NOT NULL DEFAULT 'intermediate' CHECK (skill_group IN ('beginner', 'intermediate', 'advanced')),
  check_in_status TEXT NOT NULL DEFAULT 'checked_in' CHECK (check_in_status IN ('checked_in', 'checked_out', 'resting')),
  games_played INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  total_waiting_time_ms BIGINT NOT NULL DEFAULT 0,
  court_time_ms BIGINT NOT NULL DEFAULT 0,
  schedule_difficulty NUMERIC(5,2) NOT NULL DEFAULT 0,
  difficulty_level TEXT NOT NULL DEFAULT 'balanced' CHECK (difficulty_level IN ('easy', 'balanced', 'hard')),
  partner_history JSONB NOT NULL DEFAULT '[]',
  opponent_history JSONB NOT NULL DEFAULT '[]',
  fixed_partner_id UUID,
  current_streak INTEGER NOT NULL DEFAULT 0,
  last_match_ended_at TIMESTAMPTZ,
  checked_in_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(session_id, player_id)
);

-- Matches table
CREATE TABLE matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  court_number INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'current', 'in_progress', 'completed', 'cancelled')),
  queue_position TEXT NOT NULL DEFAULT 'future' CHECK (queue_position IN ('current', 'next', 'future')),
  queue_order INTEGER NOT NULL DEFAULT 0,
  team1 JSONB NOT NULL,
  team2 JSONB NOT NULL,
  winning_team SMALLINT CHECK (winning_team IN (1, 2)),
  score_team1 INTEGER,
  score_team2 INTEGER,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Match players junction (normalized player-match relationship)
CREATE TABLE match_players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_id UUID NOT NULL,
  team_number SMALLINT NOT NULL CHECK (team_number IN (1, 2)),
  is_winner BOOLEAN,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(match_id, player_id)
);

-- Fixed partner pairings
CREATE TABLE fixed_pairs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  player1_id UUID NOT NULL,
  player2_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(session_id, player1_id, player2_id)
);

-- Rest status tracking
CREATE TABLE rest_status (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  player_id UUID NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  UNIQUE(session_id, player_id, started_at)
);

-- Scoreboard snapshots
CREATE TABLE scoreboard (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  snapshot JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Audit logs
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  payload JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_sessions_status ON sessions(status);
CREATE INDEX idx_sessions_date ON sessions(date);
CREATE INDEX idx_session_players_session_id ON session_players(session_id);
CREATE INDEX idx_session_players_check_in ON session_players(check_in_status);
CREATE INDEX idx_matches_session_id ON matches(session_id);
CREATE INDEX idx_matches_status ON matches(status);
CREATE INDEX idx_match_players_match_id ON match_players(match_id);
CREATE INDEX idx_fixed_pairs_session_id ON fixed_pairs(session_id);
CREATE INDEX idx_rest_status_session_id ON rest_status(session_id);
CREATE INDEX idx_scoreboard_session_id ON scoreboard(session_id);
CREATE INDEX idx_audit_logs_session_id ON audit_logs(session_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

-- Seed balancing algorithms
INSERT INTO algorithms (name, slug, description) VALUES
  ('Rotational', 'rotational', 'Equal play time and court rotation'),
  ('Skill Based', 'skill_based', 'Balanced teams by skill level'),
  ('Balanced Rotation', 'balanced_rotation', 'Optimal blend of fairness and skill balance'),
  ('Random', 'random', 'Random pairings with waiting time priority'),
  ('Competitive', 'competitive', 'Challenging matches with skill spread'),
  ('Social', 'social', 'Maximize partner variety and social mixing');

-- Enable RLS on all tables
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE fixed_pairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE rest_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE scoreboard ENABLE ROW LEVEL SECURITY;
ALTER TABLE algorithms ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Public access policies (no auth for MVP — tighten when auth is added)
CREATE POLICY "Allow all access to sessions" ON sessions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to players" ON players FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to session_players" ON session_players FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to matches" ON matches FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to match_players" ON match_players FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to fixed_pairs" ON fixed_pairs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to rest_status" ON rest_status FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to scoreboard" ON scoreboard FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to algorithms" ON algorithms FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to audit_logs" ON audit_logs FOR ALL USING (true) WITH CHECK (true);

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE session_players;
ALTER PUBLICATION supabase_realtime ADD TABLE matches;
