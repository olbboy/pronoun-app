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
import {
  buildDashboardPayload,
  computeUpdatedStreak,
  generateId,
  generateSyncCode,
  type HouseholdBundle,
  type StorageRepositoryPort,
} from './types.ts';

interface StoredHousehold {
  id: string;
  syncCode: string;
  role: 'parent' | 'teacher';
  createdAt: string;
}

export class MemoryRepository implements StorageRepositoryPort {
  private households = new Map<string, StoredHousehold>();
  private syncCodeIndex = new Map<string, string>();
  private profiles = new Map<string, ChildProfile>();
  private mastery = new Map<string, Map<string, MasteryRecord>>();
  private sessions = new Map<string, Map<string, CompletedSessionEvent>>();
  private customWords = new Map<string, CustomWord[]>();
  private settings = new Map<string, ParentSettings>();

  async createHouseholdWithProfile(input: CreateHouseholdRequest): Promise<HouseholdBundle> {
    const now = new Date().toISOString();
    const householdId = generateId('hh');
    let syncCode = generateSyncCode();
    while (this.syncCodeIndex.has(syncCode)) {
      syncCode = generateSyncCode();
    }

    const household: StoredHousehold = { id: householdId, syncCode, role: input.role, createdAt: now };
    this.households.set(householdId, household);
    this.syncCodeIndex.set(syncCode.toUpperCase(), householdId);

    const profile: ChildProfile = {
      id: generateId('kid'),
      householdId,
      displayName: input.displayName,
      ageYears: input.ageYears,
      avatarId: input.avatarId,
      voiceRate: input.ageYears <= 4 ? 0.95 : 1.0,
      streakDays: 0,
      totalStars: 0,
      lastActiveDate: null,
      createdAt: now,
      updatedAt: now,
    };
    this.profiles.set(profile.id, profile);

    const settings: ParentSettings = {
      householdId,
      dailyLimitMinutes: 15,
      audioSpeed: profile.voiceRate,
      teacherRegion: 'north',
      praiseRegion: 'south',
      teacherVolume: 1.0,
      praiseVolume: 1.0,
      showPhoneticHints: true,
      reducedMotion: false,
      updatedAt: now,
    };
    this.settings.set(householdId, settings);
    this.customWords.set(householdId, []);

    return {
      household,
      profiles: [profile],
      settings,
      customWords: [],
    };
  }

  async getHouseholdBySyncCode(syncCode: string): Promise<HouseholdBundle | null> {
    const householdId = this.syncCodeIndex.get(syncCode.trim().toUpperCase());
    if (!householdId) return null;
    const household = this.households.get(householdId);
    if (!household) return null;

    const profiles = [...this.profiles.values()].filter((p) => p.householdId === householdId);
    const settings = this.settings.get(householdId)!;
    const customWords = this.customWords.get(householdId) ?? [];
    return { household, profiles, settings, customWords };
  }

  async createProfile(syncCode: string, input: CreateProfileRequest): Promise<ChildProfile | null> {
    const householdId = this.syncCodeIndex.get(syncCode.trim().toUpperCase());
    if (!householdId) return null;

    const now = new Date().toISOString();
    const profile: ChildProfile = {
      id: generateId('kid'),
      householdId,
      displayName: input.displayName,
      ageYears: input.ageYears,
      avatarId: input.avatarId,
      voiceRate: input.ageYears <= 4 ? 0.95 : 1.0,
      streakDays: 0,
      totalStars: 0,
      lastActiveDate: null,
      createdAt: now,
      updatedAt: now,
    };
    this.profiles.set(profile.id, profile);
    return profile;
  }

  async getProfileById(profileId: string): Promise<ChildProfile | null> {
    return this.profiles.get(profileId) ?? null;
  }

  async updateProfile(profileId: string, input: UpdateProfileRequest): Promise<ChildProfile | null> {
    const current = this.profiles.get(profileId);
    if (!current) return null;
    const updated: ChildProfile = {
      ...current,
      displayName: input.displayName ?? current.displayName,
      ageYears: input.ageYears ?? current.ageYears,
      avatarId: input.avatarId ?? current.avatarId,
      voiceRate: input.voiceRate ?? current.voiceRate,
      updatedAt: new Date().toISOString(),
    };
    this.profiles.set(profileId, updated);
    return updated;
  }

  async syncProfileBatch(
    profileId: string,
    batch: SyncBatchRequest
  ): Promise<{ profile: ChildProfile; acceptedSessions: number; updatedMasteryCount: number } | null> {
    const current = this.profiles.get(profileId);
    if (!current) return null;

    const sessionMap = this.sessions.get(profileId) ?? new Map<string, CompletedSessionEvent>();
    this.sessions.set(profileId, sessionMap);

    let acceptedSessions = 0;
    let addedStars = 0;

    for (const s of batch.sessions) {
      if (!sessionMap.has(s.id)) {
        sessionMap.set(s.id, s);
        acceptedSessions += 1;
        addedStars += s.starsEarned;
      }
    }

    const masteryMap = this.mastery.get(profileId) ?? new Map<string, MasteryRecord>();
    this.mastery.set(profileId, masteryMap);
    for (const m of batch.masteryUpdates) {
      masteryMap.set(m.itemKey, m);
    }

    const nextStreak =
      acceptedSessions > 0 || batch.masteryUpdates.length > 0
        ? computeUpdatedStreak(current.streakDays, current.lastActiveDate, batch.activeDate)
        : current.streakDays;

    const updated: ChildProfile = {
      ...current,
      totalStars: current.totalStars + addedStars,
      streakDays: nextStreak,
      lastActiveDate: acceptedSessions > 0 ? batch.activeDate : current.lastActiveDate,
      updatedAt: new Date().toISOString(),
    };
    this.profiles.set(profileId, updated);

    return {
      profile: updated,
      acceptedSessions,
      updatedMasteryCount: batch.masteryUpdates.length,
    };
  }

  async getProfileDashboard(profileId: string, todayDate: string): Promise<DashboardResponse | null> {
    const profile = this.profiles.get(profileId);
    if (!profile) return null;

    const masteryList = [...(this.mastery.get(profileId)?.values() ?? [])];
    const recentSessions = [...(this.sessions.get(profileId)?.values() ?? [])].sort((a, b) =>
      b.completedAt.localeCompare(a.completedAt)
    );

    return buildDashboardPayload(profile, masteryList, recentSessions, todayDate);
  }

  async listCustomWords(syncCode: string): Promise<CustomWord[] | null> {
    const householdId = this.syncCodeIndex.get(syncCode.trim().toUpperCase());
    if (!householdId) return null;
    return [...(this.customWords.get(householdId) ?? [])];
  }

  async addCustomWord(
    syncCode: string,
    input: { word: string; hintSentence: string; category: string; displaySpelling: string; ttsSpelling: string }
  ): Promise<CustomWord | null> {
    const householdId = this.syncCodeIndex.get(syncCode.trim().toUpperCase());
    if (!householdId) return null;
    const item: CustomWord = {
      id: generateId('cw'),
      householdId,
      word: input.word,
      hintSentence: input.hintSentence,
      category: input.category,
      displaySpelling: input.displaySpelling,
      ttsSpelling: input.ttsSpelling,
      createdAt: new Date().toISOString(),
    };
    const list = this.customWords.get(householdId) ?? [];
    list.unshift(item);
    this.customWords.set(householdId, list);
    return item;
  }

  async deleteCustomWord(syncCode: string, wordId: string): Promise<boolean> {
    const householdId = this.syncCodeIndex.get(syncCode.trim().toUpperCase());
    if (!householdId) return false;
    const list = this.customWords.get(householdId) ?? [];
    const next = list.filter((w) => w.id !== wordId);
    if (next.length === list.length) return false;
    this.customWords.set(householdId, next);
    return true;
  }

  async getParentSettings(syncCode: string): Promise<ParentSettings | null> {
    const householdId = this.syncCodeIndex.get(syncCode.trim().toUpperCase());
    if (!householdId) return null;
    return this.settings.get(householdId) ?? null;
  }

  async updateParentSettings(
    syncCode: string,
    input: UpdateParentSettingsRequest
  ): Promise<ParentSettings | null> {
    const householdId = this.syncCodeIndex.get(syncCode.trim().toUpperCase());
    if (!householdId) return null;
    const current = this.settings.get(householdId);
    if (!current) return null;
    const updated: ParentSettings = {
      ...current,
      dailyLimitMinutes: input.dailyLimitMinutes ?? current.dailyLimitMinutes,
      audioSpeed: input.audioSpeed ?? current.audioSpeed,
      teacherRegion: input.teacherRegion ?? current.teacherRegion,
      praiseRegion: input.praiseRegion ?? current.praiseRegion,
      teacherVolume: input.teacherVolume ?? current.teacherVolume,
      praiseVolume: input.praiseVolume ?? current.praiseVolume,
      showPhoneticHints: input.showPhoneticHints ?? current.showPhoneticHints,
      reducedMotion: input.reducedMotion ?? current.reducedMotion,
      updatedAt: new Date().toISOString(),
    };
    this.settings.set(householdId, updated);
    return updated;
  }
}
