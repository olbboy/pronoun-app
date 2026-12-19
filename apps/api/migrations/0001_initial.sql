-- Vần Vui D1 Schema (Cloudflare Free Tier Optimized: 100% indexed to avoid full-table scans)

CREATE TABLE IF NOT EXISTS households (
  id TEXT PRIMARY KEY,
  sync_code TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'parent',
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_households_sync_code
  ON households(sync_code);

CREATE TABLE IF NOT EXISTS child_profiles (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  age_years INTEGER NOT NULL CHECK(age_years BETWEEN 3 AND 6),
  avatar_id TEXT NOT NULL,
  voice_rate REAL NOT NULL DEFAULT 0.88,
  streak_days INTEGER NOT NULL DEFAULT 0,
  total_stars INTEGER NOT NULL DEFAULT 0,
  last_active_date TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_profiles_household
  ON child_profiles(household_id);

CREATE TABLE IF NOT EXISTS mastery_records (
  profile_id TEXT NOT NULL,
  item_key TEXT NOT NULL,
  item_type TEXT NOT NULL,
  box INTEGER NOT NULL DEFAULT 1,
  correct_count INTEGER NOT NULL DEFAULT 0,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  next_review_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (profile_id, item_key),
  FOREIGN KEY (profile_id) REFERENCES child_profiles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_mastery_due
  ON mastery_records(profile_id, next_review_at);

CREATE TABLE IF NOT EXISTS practice_sessions (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  stars_earned INTEGER NOT NULL,
  accuracy_pct INTEGER NOT NULL,
  duration_sec INTEGER NOT NULL,
  words_practiced_json TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  FOREIGN KEY (profile_id) REFERENCES child_profiles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_profile_date
  ON practice_sessions(profile_id, completed_at DESC);

CREATE TABLE IF NOT EXISTS custom_words (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL,
  word TEXT NOT NULL,
  hint_sentence TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Gia đình',
  display_spelling TEXT NOT NULL,
  tts_spelling TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_custom_words_household
  ON custom_words(household_id, created_at DESC);

CREATE TABLE IF NOT EXISTS parent_settings (
  household_id TEXT PRIMARY KEY,
  daily_limit_minutes INTEGER NOT NULL DEFAULT 15,
  audio_speed REAL NOT NULL DEFAULT 0.88,
  show_phonetic_hints INTEGER NOT NULL DEFAULT 1,
  reduced_motion INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE
);
