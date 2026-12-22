import type {
  ChildProfile,
  CompletedSessionEvent,
  CreateHouseholdRequest,
  CustomWord,
  CustomWordInput,
  DashboardResponse,
  MasteryRecord,
  ParentSettings,
  UpdateParentSettingsRequest,
} from '@vanvui/shared-contracts';
import { apiConfig } from './platform';

const API_BASE = apiConfig.baseUrl;

export interface HouseholdBundleResponse {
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

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  if (!apiConfig.syncAvailable) {
    // Native shell built without a server URL: stay local, never hit capacitor://localhost/api.
    throw new Error('Đồng bộ đang tắt trên thiết bị này.');
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: 'Không thể kết nối máy chủ.' }));
    throw new Error((body as { message?: string }).message ?? `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export const apiClient = {
  health: () => apiFetch<{ ok: boolean; service: string; freeTierSafe: boolean }>('/api/v1/health'),

  createHousehold: (input: CreateHouseholdRequest) =>
    apiFetch<HouseholdBundleResponse>('/api/v1/households', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  getHousehold: (syncCode: string) =>
    apiFetch<HouseholdBundleResponse>(`/api/v1/households/${encodeURIComponent(syncCode.trim().toUpperCase())}`),

  syncProfileBatch: (
    profileId: string,
    payload: {
      sessions: CompletedSessionEvent[];
      masteryUpdates: MasteryRecord[];
      activeDate: string;
    }
  ) =>
    apiFetch<{ profile: ChildProfile; acceptedSessions: number; updatedMasteryCount: number }>(
      `/api/v1/profiles/${encodeURIComponent(profileId)}/sync`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  getDashboard: (profileId: string, date: string) =>
    apiFetch<DashboardResponse>(
      `/api/v1/profiles/${encodeURIComponent(profileId)}/dashboard?date=${encodeURIComponent(date)}`
    ),

  addCustomWord: (syncCode: string, input: CustomWordInput) =>
    apiFetch<{ word: CustomWord }>(`/api/v1/households/${encodeURIComponent(syncCode)}/custom-words`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  deleteCustomWord: (syncCode: string, wordId: string) =>
    apiFetch<{ deleted: boolean }>(
      `/api/v1/households/${encodeURIComponent(syncCode)}/custom-words/${encodeURIComponent(wordId)}`,
      { method: 'DELETE' }
    ),

  updateSettings: (syncCode: string, input: UpdateParentSettingsRequest) =>
    apiFetch<{ settings: ParentSettings }>(`/api/v1/households/${encodeURIComponent(syncCode)}/settings`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
};
