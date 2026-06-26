-- Expand skill_group check constraint for granular skill levels
ALTER TABLE session_players DROP CONSTRAINT IF EXISTS session_players_skill_group_check;
ALTER TABLE session_players ADD CONSTRAINT session_players_skill_group_check
  CHECK (skill_group IN (
    'unassigned',
    'beginner',
    'lower_intermediate',
    'intermediate',
    'upper_intermediate',
    'advanced'
  ));

ALTER TABLE players DROP CONSTRAINT IF EXISTS players_skill_group_check;
ALTER TABLE players ADD CONSTRAINT players_skill_group_check
  CHECK (skill_group IN (
    'unassigned',
    'beginner',
    'lower_intermediate',
    'intermediate',
    'upper_intermediate',
    'advanced'
  ));
