import { computeNextMastery, spellSyllable, type CurriculumTrack } from '@vanvui/phonics-engine';
import type {
  AvatarId,
  ChildProfile,
  CompletedSessionEvent,
  CustomWord,
  MasteryRecord,
  ParentSettings,
  UpdateParentSettingsRequest,
} from '@vanvui/shared-contracts';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiClient } from './api-client';
import { apiConfig } from './platform';
import { audioEngine } from './audio-engine';
import { finishWay, type PoemProgress, type PoemWay } from './poem-progress';

const STORAGE_KEY = 'vanvui_state_v1';

interface LocalAppState {
  syncCode: string | null;
  role: 'parent' | 'teacher';
  profile: ChildProfile | null;
  settings: ParentSettings;
  mastery: Record<string, MasteryRecord>;
  sessions: CompletedSessionEvent[];
  pendingSessions: CompletedSessionEvent[];
  customWords: CustomWord[];
  completedLessons: Record<string, number>; // lessonId -> best stars (1..3)
  poemWays: PoemProgress;
  curriculumTrack: CurriculumTrack;
  muted: boolean;
  sessionStartMs: number;
  lastSyncedAt: string | null;
}

const DEFAULT_SETTINGS: ParentSettings = {
  householdId: 'local',
  dailyLimitMinutes: 15,
  audioSpeed: 1.0,
  teacherRegion: 'north',
  praiseRegion: 'south',
  teacherVolume: 1.0,
  praiseVolume: 1.0,
  showPhoneticHints: true,
  reducedMotion: false,
  updatedAt: new Date().toISOString(),
};

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function createInitialState(): LocalAppState {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalAppState>;
        const mergedSettings: ParentSettings = { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) };
        // One-time migration: old profiles auto-set 0.84x/0.88x/0.90x which double-slowed studio clips & caused iPad Safari WSOLA crackle
        if (
          window.localStorage.getItem('vanvui_audio_rate_v2') !== '1' &&
          mergedSettings.audioSpeed <= 0.92
        ) {
          mergedSettings.audioSpeed = 1.0;
          window.localStorage.setItem('vanvui_audio_rate_v2', '1');
        }
        return {
          syncCode: parsed.syncCode ?? null,
          role: parsed.role ?? 'parent',
          profile: parsed.profile ?? null,
          settings: mergedSettings,
          mastery: parsed.mastery ?? {},
          sessions: parsed.sessions ?? [],
          pendingSessions: parsed.pendingSessions ?? [],
          customWords: parsed.customWords ?? [],
          completedLessons: parsed.completedLessons ?? {},
          poemWays: parsed.poemWays ?? {},
          curriculumTrack: parsed.curriculumTrack === 'sgk_full' ? 'sgk_full' : 'preschool',
          muted: parsed.muted ?? false,
          sessionStartMs: Date.now(),
          lastSyncedAt: parsed.lastSyncedAt ?? null,
        };
      }
    } catch {
      // Ignore corrupt storage
    }
  }
  return {
    syncCode: null,
    role: 'parent',
    profile: null,
    settings: DEFAULT_SETTINGS,
    mastery: {},
    sessions: [],
    pendingSessions: [],
    customWords: [],
    completedLessons: {},
    poemWays: {},
    curriculumTrack: 'preschool',
    muted: false,
    sessionStartMs: Date.now(),
    lastSyncedAt: null,
  };
}

interface AppStoreValue {
  state: LocalAppState;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'offline';
  minutesUsedToday: number;
  screenTimeReached: boolean;
  dismissScreenTimeReminder: () => void;
  toggleMute: () => void;
  setCurriculumTrack: (track: CurriculumTrack) => void;
  completePoemWay: (poemId: string, way: PoemWay) => void;
  onboardChild: (input: {
    role: 'parent' | 'teacher';
    displayName: string;
    ageYears: number;
    avatarId: AvatarId;
  }) => Promise<void>;
  restoreBySyncCode: (syncCode: string) => Promise<boolean>;
  recordLessonCompleted: (input: {
    lessonId: string;
    starsEarned: number;
    accuracyPct: number;
    durationSec: number;
    practicedItems: Array<{ key: string; type: MasteryRecord['itemType']; correct: boolean }>;
    wordsPracticed: string[];
  }) => Promise<void>;
  addFamilyWord: (word: string, hintSentence: string, category: string) => Promise<void>;
  removeFamilyWord: (wordId: string) => Promise<void>;
  updateParentSettings: (patch: UpdateParentSettingsRequest) => Promise<void>;
  flushSync: () => Promise<void>;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LocalAppState>(createInitialState);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'offline'>('idle');
  const [reminderDismissed, setReminderDismissed] = useState(false);
  const [elapsedMinutes, setElapsedMinutes] = useState(0);

  // Persist to localStorage cleanly
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota full — non-fatal
    }
  }, [state]);

  // Keep AudioEngine synced with state
  useEffect(() => {
    audioEngine.setMuted(state.muted);
    audioEngine.setRate(state.settings.audioSpeed);
    audioEngine.setVoicePreferences({
      teacherRegion: state.settings.teacherRegion,
      praiseRegion: state.settings.praiseRegion,
      teacherVolume: state.settings.teacherVolume,
      praiseVolume: state.settings.praiseVolume,
    });
  }, [
    state.muted,
    state.settings.audioSpeed,
    state.settings.teacherRegion,
    state.settings.praiseRegion,
    state.settings.teacherVolume,
    state.settings.praiseVolume,
  ]);

  // Gentle screen-time ticker (checks once per 30s — zero perf overhead)
  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedMinutes(Math.floor((Date.now() - state.sessionStartMs) / 60000));
    }, 30000);
    return () => window.clearInterval(id);
  }, [state.sessionStartMs]);

  const minutesUsedToday = useMemo(() => {
    const today = todayIsoDate();
    const completedSec = state.sessions
      .filter((s) => s.completedAt.startsWith(today))
      .reduce((acc, s) => acc + s.durationSec, 0);
    return Math.max(elapsedMinutes, Math.round(completedSec / 60));
  }, [state.sessions, elapsedMinutes]);

  const screenTimeReached =
    !reminderDismissed && minutesUsedToday >= state.settings.dailyLimitMinutes;

  const dismissScreenTimeReminder = useCallback(() => setReminderDismissed(true), []);

  const toggleMute = useCallback(() => {
    setState((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const setCurriculumTrack = useCallback((curriculumTrack: CurriculumTrack) => {
    setState((prev) => ({ ...prev, curriculumTrack }));
  }, []);

  const completePoemWay = useCallback((poemId: string, way: PoemWay) => {
    setState((prev) => ({ ...prev, poemWays: finishWay(prev.poemWays, poemId, way) }));
  }, []);

  const onboardChild = useCallback(
    async (input: {
      role: 'parent' | 'teacher';
      displayName: string;
      ageYears: number;
      avatarId: AvatarId;
    }) => {
      const now = new Date().toISOString();
      try {
        if (!apiConfig.syncAvailable) {
          // Local-only shell (iOS build without a server URL): the child's name never leaves the device.
          throw new Error('sync unavailable');
        }
        setSyncStatus('syncing');
        const bundle = await apiClient.createHousehold(input);
        const profile = bundle.profiles[0]!;
        setState((prev) => ({
          ...prev,
          syncCode: bundle.household.syncCode,
          role: bundle.household.role,
          profile,
          settings: bundle.settings,
          customWords: bundle.customWords,
          lastSyncedAt: now,
        }));
        setSyncStatus('synced');
      } catch {
        // Offline-first graceful fallback: child never blocked!
        const fallbackCode = `GA-${Math.floor(1000 + Math.random() * 9000)}`;
        const localProfile: ChildProfile = {
          id: `local_${Date.now()}`,
          householdId: 'local',
          displayName: input.displayName,
          ageYears: input.ageYears,
          avatarId: input.avatarId,
          voiceRate: 1.0,
          streakDays: 1,
          totalStars: 0,
          lastActiveDate: todayIsoDate(),
          createdAt: now,
          updatedAt: now,
        };
        setState((prev) => ({
          ...prev,
          syncCode: fallbackCode,
          role: input.role,
          profile: localProfile,
          settings: { ...prev.settings, audioSpeed: localProfile.voiceRate },
        }));
        setSyncStatus('offline');
      }
    },
    []
  );

  const restoreBySyncCode = useCallback(async (syncCode: string): Promise<boolean> => {
    try {
      setSyncStatus('syncing');
      const bundle = await apiClient.getHousehold(syncCode);
      const profile = bundle.profiles[0] ?? null;
      let masteryMap: Record<string, MasteryRecord> = {};
      let recentSessions: CompletedSessionEvent[] = [];
      const completedLessons: Record<string, number> = {};

      if (profile) {
        const dash = await apiClient.getDashboard(profile.id, todayIsoDate());
        for (const m of dash.mastery) masteryMap[m.itemKey] = m;
        recentSessions = dash.recentSessions;
        for (const s of dash.recentSessions) {
          completedLessons[s.lessonId] = Math.max(completedLessons[s.lessonId] ?? 0, s.starsEarned);
        }
      }

      setState((prev) => ({
        ...prev,
        syncCode: bundle.household.syncCode,
        role: bundle.household.role,
        profile,
        settings: bundle.settings,
        customWords: bundle.customWords,
        mastery: masteryMap,
        sessions: recentSessions,
        pendingSessions: [],
        completedLessons,
        // Bows live on this device only: another child's kites are not this child's.
        poemWays: !prev.profile || prev.profile.id === profile?.id ? prev.poemWays : {},
        lastSyncedAt: new Date().toISOString(),
      }));
      setSyncStatus('synced');
      return true;
    } catch {
      setSyncStatus('offline');
      return false;
    }
  }, []);

  const recordLessonCompleted = useCallback(
    async (input: {
      lessonId: string;
      starsEarned: number;
      accuracyPct: number;
      durationSec: number;
      practicedItems: Array<{ key: string; type: MasteryRecord['itemType']; correct: boolean }>;
      wordsPracticed: string[];
    }) => {
      const now = new Date().toISOString();
      const sessionEvent: CompletedSessionEvent = {
        id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        lessonId: input.lessonId,
        starsEarned: input.starsEarned,
        accuracyPct: input.accuracyPct,
        durationSec: Math.max(10, input.durationSec),
        wordsPracticed: input.wordsPracticed,
        completedAt: now,
      };

      let updatedMasteryList: MasteryRecord[] = [];
      let activeProfileId: string | null = null;
      let queuedSessions: CompletedSessionEvent[] = [];

      setState((prev) => {
        const nextMastery = { ...prev.mastery };
        for (const item of input.practicedItems) {
          const prevRec = nextMastery[item.key];
          const computed = computeNextMastery(
            prevRec
              ? {
                  ...prevRec,
                  box: Math.min(5, Math.max(1, prevRec.box)) as 1 | 2 | 3 | 4 | 5,
                }
              : undefined,
            item.key,
            item.type,
            item.correct,
            now
          );
          nextMastery[item.key] = computed;
          updatedMasteryList.push(computed);
        }

        const nextProfile = prev.profile
          ? {
              ...prev.profile,
              totalStars: prev.profile.totalStars + input.starsEarned,
              streakDays: Math.max(1, prev.profile.streakDays),
              lastActiveDate: todayIsoDate(),
              updatedAt: now,
            }
          : null;

        activeProfileId = nextProfile?.id ?? null;
        // Bounded: with sync off (the iOS default) nothing ever drains this queue.
        queuedSessions = [...prev.pendingSessions, sessionEvent].slice(-200);

        return {
          ...prev,
          profile: nextProfile,
          mastery: nextMastery,
          sessions: [sessionEvent, ...prev.sessions].slice(0, 60),
          pendingSessions: queuedSessions,
          completedLessons: {
            ...prev.completedLessons,
            [input.lessonId]: Math.max(prev.completedLessons[input.lessonId] ?? 0, input.starsEarned),
          },
        };
      });

      // Batched idempotent sync to Cloudflare Worker + D1
      if (activeProfileId && !(activeProfileId as string).startsWith('local_')) {
        try {
          setSyncStatus('syncing');
          const res = await apiClient.syncProfileBatch(activeProfileId, {
            sessions: queuedSessions,
            masteryUpdates: updatedMasteryList,
            activeDate: todayIsoDate(),
          });
          setState((prev) => ({
            ...prev,
            profile: res.profile,
            pendingSessions: [],
            lastSyncedAt: new Date().toISOString(),
          }));
          setSyncStatus('synced');
        } catch {
          setSyncStatus('offline');
        }
      }
    },
    []
  );

  const flushSync = useCallback(async () => {
    if (!state.profile || state.profile.id.startsWith('local_')) return;
    try {
      setSyncStatus('syncing');
      const res = await apiClient.syncProfileBatch(state.profile.id, {
        sessions: state.pendingSessions,
        masteryUpdates: Object.values(state.mastery),
        activeDate: todayIsoDate(),
      });
      setState((prev) => ({
        ...prev,
        profile: res.profile,
        pendingSessions: [],
        lastSyncedAt: new Date().toISOString(),
      }));
      setSyncStatus('synced');
    } catch {
      setSyncStatus('offline');
    }
  }, [state.profile, state.pendingSessions, state.mastery]);

  const addFamilyWord = useCallback(
    async (word: string, hintSentence: string, category: string) => {
      const cleanWord = word.trim();
      if (!cleanWord) return;
      const syllables = cleanWord.split(/\s+/).filter(Boolean).slice(0, 4);
      const spelled = syllables.map((s) => spellSyllable(s));
      const optimistic: CustomWord = {
        id: `cw_${Date.now()}`,
        householdId: state.profile?.householdId ?? 'local',
        word: cleanWord,
        hintSentence: hintSentence.trim(),
        category,
        displaySpelling: spelled.map((s) => s.displayText).join(' · '),
        ttsSpelling: spelled.map((s) => s.ttsText).join(' '),
        createdAt: new Date().toISOString(),
      };

      if (state.syncCode && state.profile && !state.profile.id.startsWith('local_')) {
        try {
          const res = await apiClient.addCustomWord(state.syncCode, {
            word: cleanWord,
            hintSentence: hintSentence.trim(),
            category,
          });
          setState((prev) => ({ ...prev, customWords: [res.word, ...prev.customWords] }));
          return;
        } catch {
          // Offline fallback
        }
      }
      setState((prev) => ({ ...prev, customWords: [optimistic, ...prev.customWords] }));
    },
    [state.syncCode, state.profile]
  );

  const removeFamilyWord = useCallback(
    async (wordId: string) => {
      setState((prev) => ({
        ...prev,
        customWords: prev.customWords.filter((w) => w.id !== wordId),
      }));
      if (state.syncCode && state.profile && !state.profile.id.startsWith('local_')) {
        try {
          await apiClient.deleteCustomWord(state.syncCode, wordId);
        } catch {
          // Already removed locally
        }
      }
    },
    [state.syncCode, state.profile]
  );

  const updateParentSettings = useCallback(
    async (patch: UpdateParentSettingsRequest) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch, updatedAt: new Date().toISOString() },
      }));
      if (state.syncCode && state.profile && !state.profile.id.startsWith('local_')) {
        try {
          const res = await apiClient.updateSettings(state.syncCode, patch);
          setState((prev) => ({ ...prev, settings: res.settings }));
        } catch {
          // Persisted locally
        }
      }
    },
    [state.syncCode, state.profile]
  );

  const value = useMemo<AppStoreValue>(
    () => ({
      state,
      syncStatus,
      minutesUsedToday,
      screenTimeReached,
      dismissScreenTimeReminder,
      toggleMute,
      setCurriculumTrack,
      completePoemWay,
      onboardChild,
      restoreBySyncCode,
      recordLessonCompleted,
      addFamilyWord,
      removeFamilyWord,
      updateParentSettings,
      flushSync,
    }),
    [
      state,
      syncStatus,
      minutesUsedToday,
      screenTimeReached,
      dismissScreenTimeReminder,
      toggleMute,
      setCurriculumTrack,
      completePoemWay,
      onboardChild,
      restoreBySyncCode,
      recordLessonCompleted,
      addFamilyWord,
      removeFamilyWord,
      updateParentSettings,
      flushSync,
    ]
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore() {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error('useAppStore must be used within AppStoreProvider');
  return ctx;
}
