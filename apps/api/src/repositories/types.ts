import type {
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

export interface HouseholdBundle {
  household: {
    id: string;
    syncCode: string;
    role: 'parent' | 'teacher';
    createdAt: string;
  };
  profiles: ChildProfile[];
  settings: ParentSettings;
  customWords: CustomWord[];
}

export interface StorageRepositoryPort {
  createHouseholdWithProfile(input: CreateHouseholdRequest): Promise<HouseholdBundle>;
  getHouseholdBySyncCode(syncCode: string): Promise<HouseholdBundle | null>;
  createProfile(syncCode: string, input: CreateProfileRequest): Promise<ChildProfile | null>;
  getProfileById(profileId: string): Promise<ChildProfile | null>;
  updateProfile(profileId: string, input: UpdateProfileRequest): Promise<ChildProfile | null>;
  syncProfileBatch(
    profileId: string,
    batch: SyncBatchRequest
  ): Promise<{ profile: ChildProfile; acceptedSessions: number; updatedMasteryCount: number } | null>;
  getProfileDashboard(profileId: string, todayDate: string): Promise<DashboardResponse | null>;
  listCustomWords(syncCode: string): Promise<CustomWord[] | null>;
  addCustomWord(
    syncCode: string,
    input: { word: string; hintSentence: string; category: string; displaySpelling: string; ttsSpelling: string }
  ): Promise<CustomWord | null>;
  deleteCustomWord(syncCode: string, wordId: string): Promise<boolean>;
  getParentSettings(syncCode: string): Promise<ParentSettings | null>;
  updateParentSettings(syncCode: string, input: UpdateParentSettingsRequest): Promise<ParentSettings | null>;
}

const SYNC_PREFIXES = ['GA', 'THO', 'MEO', 'CA', 'HOA', 'TRE', 'SAO', 'CUA'] as const;

export function generateSyncCode(): string {
  const prefix = SYNC_PREFIXES[Math.floor(Math.random() * SYNC_PREFIXES.length)] ?? 'GA';
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

export function generateId(prefix: string): string {
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 14);
  return `${prefix}_${rand}`;
}

export function computeUpdatedStreak(
  currentStreak: number,
  lastActiveDate: string | null,
  activeDate: string
): number {
  if (!lastActiveDate) return 1;
  if (lastActiveDate === activeDate) return Math.max(1, currentStreak);

  const prev = Date.parse(`${lastActiveDate}T00:00:00Z`);
  const next = Date.parse(`${activeDate}T00:00:00Z`);
  const diffDays = Math.round((next - prev) / (24 * 60 * 60 * 1000));
  if (diffDays === 1) return currentStreak + 1;
  if (diffDays > 1) return 1;
  return Math.max(1, currentStreak);
}

const DAY_LABELS_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const;

export function buildDashboardPayload(
  profile: ChildProfile,
  mastery: MasteryRecord[],
  recentSessions: CompletedSessionEvent[],
  todayDate: string
): DashboardResponse {
  const baseMs = Date.parse(`${todayDate}T00:00:00Z`);
  const weekMap = new Map<string, { sessions: number; stars: number }>();

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(baseMs - offset * 86400_000).toISOString().slice(0, 10);
    weekMap.set(d, { sessions: 0, stars: 0 });
  }

  let minutesTodaySec = 0;
  const uniqueWords = new Set<string>();

  for (const s of recentSessions) {
    const dayKey = s.completedAt.slice(0, 10);
    const bucket = weekMap.get(dayKey);
    if (bucket) {
      bucket.sessions += 1;
      bucket.stars += s.starsEarned;
    }
    if (dayKey === todayDate) {
      minutesTodaySec += s.durationSec;
    }
    for (const w of s.wordsPracticed) {
      uniqueWords.add(w);
    }
  }

  const weekActivity = [...weekMap.entries()].map(([date, stats]) => {
    const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
    return {
      date,
      dayLabel: DAY_LABELS_VI[dow] ?? 'T2',
      sessions: stats.sessions,
      stars: stats.stars,
    };
  });

  const masteredPhonemesCount = mastery.filter((m) => m.box >= 3).length;

  return {
    profile,
    kpis: {
      totalStars: profile.totalStars,
      totalSessions: recentSessions.length,
      wordsPracticedCount: uniqueWords.size,
      masteredPhonemesCount,
      streakDays: profile.streakDays,
      minutesToday: Math.round(minutesTodaySec / 60),
    },
    weekActivity,
    mastery,
    recentSessions: recentSessions.slice(0, 15),
  };
}
