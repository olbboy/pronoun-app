import type {
  AvatarId,
  ChildProfile,
  CompletedSessionEvent,
  CreateHouseholdRequest,
  CreateProfileRequest,
  CustomWord,
  DashboardResponse,
  MasteryRecord,
  ParentSettings,
  SyncBatchRequest,
  UpdateParentSettingsRequest,
  UpdateProfileRequest,
} from '@vanvui/shared-contracts';
import {
  buildDashboardPayload,
  computeUpdatedStreak,
  generateId,
  generateSyncCode,
  type HouseholdBundle,
  type StorageRepositoryPort,
} from './types.ts';

interface ProfileRow {
  id: string;
  household_id: string;
  display_name: string;
  age_years: number;
  avatar_id: string;
  voice_rate: number;
  streak_days: number;
  total_stars: number;
  last_active_date: string | null;
  created_at: string;
  updated_at: string;
}

interface SettingsRow {
  household_id: string;
  daily_limit_minutes: number;
  audio_speed: number;
  teacher_region?: 'north' | 'south';
  praise_region?: 'north' | 'south';
  teacher_volume?: number;
  praise_volume?: number;
  show_phonetic_hints: number;
  reduced_motion: number;
  updated_at: string;
}

interface CustomWordRow {
  id: string;
  household_id: string;
  word: string;
  hint_sentence: string;
  category: string;
  display_spelling: string;
  tts_spelling: string;
  created_at: string;
}

interface MasteryRow {
  item_key: string;
  item_type: string;
  box: number;
  correct_count: number;
  attempt_count: number;
  next_review_at: string;
  updated_at: string;
}

interface SessionRow {
  id: string;
  lesson_id: string;
  stars_earned: number;
  accuracy_pct: number;
  duration_sec: number;
  words_practiced_json: string;
  completed_at: string;
}

function mapProfile(row: ProfileRow): ChildProfile {
  return {
    id: row.id,
    householdId: row.household_id,
    displayName: row.display_name,
    ageYears: row.age_years,
    avatarId: row.avatar_id as AvatarId,
    voiceRate: row.voice_rate,
    streakDays: row.streak_days,
    totalStars: row.total_stars,
    lastActiveDate: row.last_active_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSettings(row: SettingsRow): ParentSettings {
  return {
    householdId: row.household_id,
    dailyLimitMinutes: row.daily_limit_minutes,
    audioSpeed: row.audio_speed,
    teacherRegion: row.teacher_region === 'south' ? 'south' : 'north',
    praiseRegion: row.praise_region === 'north' ? 'north' : 'south',
    teacherVolume: typeof row.teacher_volume === 'number' ? row.teacher_volume : 1.0,
    praiseVolume: typeof row.praise_volume === 'number' ? row.praise_volume : 1.0,
    showPhoneticHints: row.show_phonetic_hints === 1,
    reducedMotion: row.reduced_motion === 1,
    updatedAt: row.updated_at,
  };
}

function mapCustomWord(row: CustomWordRow): CustomWord {
  return {
    id: row.id,
    householdId: row.household_id,
    word: row.word,
    hintSentence: row.hint_sentence,
    category: row.category,
    displaySpelling: row.display_spelling,
    ttsSpelling: row.tts_spelling,
    createdAt: row.created_at,
  };
}

export class D1Repository implements StorageRepositoryPort {
  constructor(private readonly db: D1Database) {}

  private async resolveHouseholdId(syncCode: string): Promise<string | null> {
    const row = await this.db
      .prepare('SELECT id FROM households WHERE sync_code = ? LIMIT 1')
      .bind(syncCode.trim().toUpperCase())
      .first<{ id: string }>();
    return row?.id ?? null;
  }

  async createHouseholdWithProfile(input: CreateHouseholdRequest): Promise<HouseholdBundle> {
    const now = new Date().toISOString();
    const householdId = generateId('hh');
    const syncCode = generateSyncCode();
    const profileId = generateId('kid');
    const voiceRate = input.ageYears <= 4 ? 0.84 : 0.9;

    await this.db.batch([
      this.db
        .prepare('INSERT INTO households (id, sync_code, role, created_at) VALUES (?, ?, ?, ?)')
        .bind(householdId, syncCode, input.role, now),
      this.db
        .prepare(
          `INSERT INTO child_profiles
            (id, household_id, display_name, age_years, avatar_id, voice_rate, streak_days, total_stars, last_active_date, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 0, 0, NULL, ?, ?)`
        )
        .bind(profileId, householdId, input.displayName, input.ageYears, input.avatarId, voiceRate, now, now),
      this.db
        .prepare(
          `INSERT INTO parent_settings
            (household_id, daily_limit_minutes, audio_speed, teacher_region, praise_region, teacher_volume, praise_volume, show_phonetic_hints, reduced_motion, updated_at)
           VALUES (?, 15, ?, 'north', 'south', 1.0, 1.0, 1, 0, ?)`
        )
        .bind(householdId, voiceRate, now),
    ]);

    return {
      household: { id: householdId, syncCode, role: input.role, createdAt: now },
      profiles: [
        {
          id: profileId,
          householdId,
          displayName: input.displayName,
          ageYears: input.ageYears,
          avatarId: input.avatarId,
          voiceRate,
          streakDays: 0,
          totalStars: 0,
          lastActiveDate: null,
          createdAt: now,
          updatedAt: now,
        },
      ],
      settings: {
        householdId,
        dailyLimitMinutes: 15,
        audioSpeed: voiceRate,
        teacherRegion: 'north',
        praiseRegion: 'south',
        teacherVolume: 1.0,
        praiseVolume: 1.0,
        showPhoneticHints: true,
        reducedMotion: false,
        updatedAt: now,
      },
      customWords: [],
    };
  }

  async getHouseholdBySyncCode(syncCode: string): Promise<HouseholdBundle | null> {
    const household = await this.db
      .prepare('SELECT id, sync_code, role, created_at FROM households WHERE sync_code = ? LIMIT 1')
      .bind(syncCode.trim().toUpperCase())
      .first<{ id: string; sync_code: string; role: 'parent' | 'teacher'; created_at: string }>();
    if (!household) return null;

    const [profilesRes, settingsRow, wordsRes] = await Promise.all([
      this.db
        .prepare('SELECT * FROM child_profiles WHERE household_id = ? ORDER BY created_at ASC')
        .bind(household.id)
        .all<ProfileRow>(),
      this.db
        .prepare('SELECT * FROM parent_settings WHERE household_id = ? LIMIT 1')
        .bind(household.id)
        .first<SettingsRow>(),
      this.db
        .prepare('SELECT * FROM custom_words WHERE household_id = ? ORDER BY created_at DESC LIMIT 100')
        .bind(household.id)
        .all<CustomWordRow>(),
    ]);

    return {
      household: {
        id: household.id,
        syncCode: household.sync_code,
        role: household.role,
        createdAt: household.created_at,
      },
      profiles: profilesRes.results.map(mapProfile),
      settings: settingsRow
        ? mapSettings(settingsRow)
        : {
            householdId: household.id,
            dailyLimitMinutes: 15,
            audioSpeed: 1.0,
            teacherRegion: 'north',
            praiseRegion: 'south',
            teacherVolume: 1.0,
            praiseVolume: 1.0,
            showPhoneticHints: true,
            reducedMotion: false,
            updatedAt: household.created_at,
          },
      customWords: wordsRes.results.map(mapCustomWord),
    };
  }

  async createProfile(syncCode: string, input: CreateProfileRequest): Promise<ChildProfile | null> {
    const householdId = await this.resolveHouseholdId(syncCode);
    if (!householdId) return null;
    const now = new Date().toISOString();
    const id = generateId('kid');
    const voiceRate = input.ageYears <= 4 ? 0.84 : 0.9;

    await this.db
      .prepare(
        `INSERT INTO child_profiles
          (id, household_id, display_name, age_years, avatar_id, voice_rate, streak_days, total_stars, last_active_date, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, 0, NULL, ?, ?)`
      )
      .bind(id, householdId, input.displayName, input.ageYears, input.avatarId, voiceRate, now, now)
      .run();

    return {
      id,
      householdId,
      displayName: input.displayName,
      ageYears: input.ageYears,
      avatarId: input.avatarId,
      voiceRate,
      streakDays: 0,
      totalStars: 0,
      lastActiveDate: null,
      createdAt: now,
      updatedAt: now,
    };
  }

  async getProfileById(profileId: string): Promise<ChildProfile | null> {
    const row = await this.db
      .prepare('SELECT * FROM child_profiles WHERE id = ? LIMIT 1')
      .bind(profileId)
      .first<ProfileRow>();
    return row ? mapProfile(row) : null;
  }

  async updateProfile(profileId: string, input: UpdateProfileRequest): Promise<ChildProfile | null> {
    const current = await this.getProfileById(profileId);
    if (!current) return null;
    const now = new Date().toISOString();
    const next: ChildProfile = {
      ...current,
      displayName: input.displayName ?? current.displayName,
      ageYears: input.ageYears ?? current.ageYears,
      avatarId: input.avatarId ?? current.avatarId,
      voiceRate: input.voiceRate ?? current.voiceRate,
      updatedAt: now,
    };
    await this.db
      .prepare(
        `UPDATE child_profiles
         SET display_name = ?, age_years = ?, avatar_id = ?, voice_rate = ?, updated_at = ?
         WHERE id = ?`
      )
      .bind(next.displayName, next.ageYears, next.avatarId, next.voiceRate, now, profileId)
      .run();
    return next;
  }

  async syncProfileBatch(
    profileId: string,
    batch: SyncBatchRequest
  ): Promise<{ profile: ChildProfile; acceptedSessions: number; updatedMasteryCount: number } | null> {
    const current = await this.getProfileById(profileId);
    if (!current) return null;

    // Check existing session IDs to make star increments strictly idempotent
    let acceptedSessions = 0;
    let addedStars = 0;
    const statements: D1PreparedStatement[] = [];

    for (const s of batch.sessions) {
      const existing = await this.db
        .prepare('SELECT id FROM practice_sessions WHERE id = ? LIMIT 1')
        .bind(s.id)
        .first<{ id: string }>();
      if (!existing) {
        acceptedSessions += 1;
        addedStars += s.starsEarned;
        statements.push(
          this.db
            .prepare(
              `INSERT OR IGNORE INTO practice_sessions
                (id, profile_id, lesson_id, stars_earned, accuracy_pct, duration_sec, words_practiced_json, completed_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              s.id,
              profileId,
              s.lessonId,
              s.starsEarned,
              s.accuracyPct,
              s.durationSec,
              JSON.stringify(s.wordsPracticed),
              s.completedAt
            )
        );
      }
    }

    for (const m of batch.masteryUpdates) {
      statements.push(
        this.db
          .prepare(
            `INSERT INTO mastery_records
              (profile_id, item_key, item_type, box, correct_count, attempt_count, next_review_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(profile_id, item_key) DO UPDATE SET
               box = excluded.box,
               correct_count = excluded.correct_count,
               attempt_count = excluded.attempt_count,
               next_review_at = excluded.next_review_at,
               updated_at = excluded.updated_at`
          )
          .bind(profileId, m.itemKey, m.itemType, m.box, m.correctCount, m.attemptCount, m.nextReviewAt, m.updatedAt)
      );
    }

    const now = new Date().toISOString();
    const nextStreak =
      acceptedSessions > 0 || batch.masteryUpdates.length > 0
        ? computeUpdatedStreak(current.streakDays, current.lastActiveDate, batch.activeDate)
        : current.streakDays;
    const nextStars = current.totalStars + addedStars;
    const nextLastActive = acceptedSessions > 0 ? batch.activeDate : current.lastActiveDate;

    statements.push(
      this.db
        .prepare(
          `UPDATE child_profiles
           SET total_stars = ?, streak_days = ?, last_active_date = ?, updated_at = ?
           WHERE id = ?`
        )
        .bind(nextStars, nextStreak, nextLastActive, now, profileId)
    );

    await this.db.batch(statements);

    return {
      profile: {
        ...current,
        totalStars: nextStars,
        streakDays: nextStreak,
        lastActiveDate: nextLastActive,
        updatedAt: now,
      },
      acceptedSessions,
      updatedMasteryCount: batch.masteryUpdates.length,
    };
  }

  async getProfileDashboard(profileId: string, todayDate: string): Promise<DashboardResponse | null> {
    const profile = await this.getProfileById(profileId);
    if (!profile) return null;

    const [masteryRes, sessionsRes] = await Promise.all([
      this.db
        .prepare('SELECT * FROM mastery_records WHERE profile_id = ? LIMIT 300')
        .bind(profileId)
        .all<MasteryRow>(),
      this.db
        .prepare('SELECT * FROM practice_sessions WHERE profile_id = ? ORDER BY completed_at DESC LIMIT 60')
        .bind(profileId)
        .all<SessionRow>(),
    ]);

    const mastery: MasteryRecord[] = masteryRes.results.map((r) => ({
      itemKey: r.item_key,
      itemType: r.item_type as MasteryRecord['itemType'],
      box: r.box,
      correctCount: r.correct_count,
      attemptCount: r.attempt_count,
      nextReviewAt: r.next_review_at,
      updatedAt: r.updated_at,
    }));

    const recentSessions: CompletedSessionEvent[] = sessionsRes.results.map((s) => ({
      id: s.id,
      lessonId: s.lesson_id,
      starsEarned: s.stars_earned,
      accuracyPct: s.accuracy_pct,
      durationSec: s.duration_sec,
      wordsPracticed: JSON.parse(s.words_practiced_json) as string[],
      completedAt: s.completed_at,
    }));

    return buildDashboardPayload(profile, mastery, recentSessions, todayDate);
  }

  async listCustomWords(syncCode: string): Promise<CustomWord[] | null> {
    const householdId = await this.resolveHouseholdId(syncCode);
    if (!householdId) return null;
    const res = await this.db
      .prepare('SELECT * FROM custom_words WHERE household_id = ? ORDER BY created_at DESC LIMIT 100')
      .bind(householdId)
      .all<CustomWordRow>();
    return res.results.map(mapCustomWord);
  }

  async addCustomWord(
    syncCode: string,
    input: { word: string; hintSentence: string; category: string; displaySpelling: string; ttsSpelling: string }
  ): Promise<CustomWord | null> {
    const householdId = await this.resolveHouseholdId(syncCode);
    if (!householdId) return null;
    const id = generateId('cw');
    const now = new Date().toISOString();
    await this.db
      .prepare(
        `INSERT INTO custom_words
          (id, household_id, word, hint_sentence, category, display_spelling, tts_spelling, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(id, householdId, input.word, input.hintSentence, input.category, input.displaySpelling, input.ttsSpelling, now)
      .run();

    return {
      id,
      householdId,
      word: input.word,
      hintSentence: input.hintSentence,
      category: input.category,
      displaySpelling: input.displaySpelling,
      ttsSpelling: input.ttsSpelling,
      createdAt: now,
    };
  }

  async deleteCustomWord(syncCode: string, wordId: string): Promise<boolean> {
    const householdId = await this.resolveHouseholdId(syncCode);
    if (!householdId) return false;
    const res = await this.db
      .prepare('DELETE FROM custom_words WHERE id = ? AND household_id = ?')
      .bind(wordId, householdId)
      .run();
    return (res.meta.changes ?? 0) > 0;
  }

  async getParentSettings(syncCode: string): Promise<ParentSettings | null> {
    const householdId = await this.resolveHouseholdId(syncCode);
    if (!householdId) return null;
    const row = await this.db
      .prepare('SELECT * FROM parent_settings WHERE household_id = ? LIMIT 1')
      .bind(householdId)
      .first<SettingsRow>();
    return row ? mapSettings(row) : null;
  }

  async updateParentSettings(
    syncCode: string,
    input: UpdateParentSettingsRequest
  ): Promise<ParentSettings | null> {
    const current = await this.getParentSettings(syncCode);
    if (!current) return null;
    const now = new Date().toISOString();
    const next: ParentSettings = {
      ...current,
      dailyLimitMinutes: input.dailyLimitMinutes ?? current.dailyLimitMinutes,
      audioSpeed: input.audioSpeed ?? current.audioSpeed,
      teacherRegion: input.teacherRegion ?? current.teacherRegion,
      praiseRegion: input.praiseRegion ?? current.praiseRegion,
      teacherVolume: input.teacherVolume ?? current.teacherVolume,
      praiseVolume: input.praiseVolume ?? current.praiseVolume,
      showPhoneticHints: input.showPhoneticHints ?? current.showPhoneticHints,
      reducedMotion: input.reducedMotion ?? current.reducedMotion,
      updatedAt: now,
    };
    await this.db
      .prepare(
        `UPDATE parent_settings
         SET daily_limit_minutes = ?, audio_speed = ?, teacher_region = ?, praise_region = ?, teacher_volume = ?, praise_volume = ?, show_phonetic_hints = ?, reduced_motion = ?, updated_at = ?
         WHERE household_id = ?`
      )
      .bind(
        next.dailyLimitMinutes,
        next.audioSpeed,
        next.teacherRegion,
        next.praiseRegion,
        next.teacherVolume,
        next.praiseVolume,
        next.showPhoneticHints ? 1 : 0,
        next.reducedMotion ? 1 : 0,
        now,
        current.householdId
      )
      .run();
    return next;
  }
}
