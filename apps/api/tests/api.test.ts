import { describe, expect, it } from 'vitest';
import { createApiApp } from '../src/app.ts';
import { MemoryRepository } from '../src/repositories/memory-repository.ts';

function buildTestApp() {
  return createApiApp({ repo: new MemoryRepository(), allowedOrigins: ['*'] });
}

describe('@vanvui/api — HTTP Seam Integration Tests', () => {
  it('returns health and OpenAPI 3.1 contract', async () => {
    const app = buildTestApp();
    const healthRes = await app.request('/api/v1/health');
    expect(healthRes.status).toBe(200);
    const health = (await healthRes.json()) as { ok: boolean; freeTierSafe: boolean };
    expect(health.ok).toBe(true);
    expect(health.freeTierSafe).toBe(true);

    const specRes = await app.request('/api/v1/openapi.json');
    expect(specRes.status).toBe(200);
    const spec = (await specRes.json()) as { openapi: string };
    expect(spec.openapi).toBe('3.1.0');
  });

  it('spells and blends Vietnamese syllables via phonics endpoints', async () => {
    const app = buildTestApp();
    const spellRes = await app.request('/api/v1/phonics/spell?word=gi%E1%BA%BFng');
    expect(spellRes.status).toBe(200);
    const spellBody = (await spellRes.json()) as { ttsText: string };
    expect(spellBody.ttsText).toBe('i ê ngờ iêng. giờ iêng giêng. sắc giếng.');

    const blendRes = await app.request('/api/v1/phonics/blend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ onset: 'c', rime: 'e', tone: 'hoi' }),
    });
    expect(blendRes.status).toBe(200);
    const blendBody = (await blendRes.json()) as { valid: boolean; word: string; autoFixed?: { fixedOnset: string } };
    expect(blendBody.valid).toBe(true);
    expect(blendBody.word).toBe('kẻ');
    expect(blendBody.autoFixed?.fixedOnset).toBe('k');
  });

  it('creates anonymous household, syncs progress idempotently, and builds parent dashboard', async () => {
    const app = buildTestApp();

    // 1. Create household + initial child profile
    const createRes = await app.request('/api/v1/households', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'parent', displayName: 'Bống', ageYears: 4, avatarId: 'ga-nang' }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      household: { syncCode: string };
      profiles: Array<{ id: string; displayName: string }>;
    };
    const syncCode = created.household.syncCode;
    const profileId = created.profiles[0]!.id;
    expect(syncCode).toMatch(/^[A-Z]+-\d{4}$/);

    // 2. Sync a completed session twice with same ID (must be idempotent!)
    const syncPayload = {
      activeDate: '2026-12-20',
      sessions: [
        {
          id: 'sess_abc123',
          lessonId: 'stage-1-1',
          starsEarned: 3,
          accuracyPct: 100,
          durationSec: 120,
          wordsPracticed: ['ba', 'bà', 'cá'],
          completedAt: '2026-12-20T02:10:00.000Z',
        },
      ],
      masteryUpdates: [
        {
          itemKey: 'a',
          itemType: 'letter',
          box: 3,
          correctCount: 3,
          attemptCount: 3,
          nextReviewAt: '2026-12-23T02:10:00.000Z',
          updatedAt: '2026-12-20T02:10:00.000Z',
        },
      ],
    };

    const sync1 = await app.request(`/api/v1/profiles/${profileId}/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(syncPayload),
    });
    expect(sync1.status).toBe(200);
    const sync1Body = (await sync1.json()) as { acceptedSessions: number; profile: { totalStars: number; streakDays: number } };
    expect(sync1Body.acceptedSessions).toBe(1);
    expect(sync1Body.profile.totalStars).toBe(3);
    expect(sync1Body.profile.streakDays).toBe(1);

    // Duplicate retry must NOT double-count stars!
    const sync2 = await app.request(`/api/v1/profiles/${profileId}/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(syncPayload),
    });
    const sync2Body = (await sync2.json()) as { acceptedSessions: number; profile: { totalStars: number } };
    expect(sync2Body.acceptedSessions).toBe(0);
    expect(sync2Body.profile.totalStars).toBe(3);

    // 3. Check parent dashboard aggregation
    const dashRes = await app.request(`/api/v1/profiles/${profileId}/dashboard?date=2026-12-20`);
    expect(dashRes.status).toBe(200);
    const dash = (await dashRes.json()) as {
      kpis: { totalStars: number; wordsPracticedCount: number; masteredPhonemesCount: number; minutesToday: number };
      weekActivity: Array<{ date: string; sessions: number }>;
    };
    expect(dash.kpis.totalStars).toBe(3);
    expect(dash.kpis.wordsPracticedCount).toBe(3);
    expect(dash.kpis.masteredPhonemesCount).toBe(1);
    expect(dash.kpis.minutesToday).toBe(2);
    expect(dash.weekActivity).toHaveLength(7);

    // 4. Add & delete custom family word + update parent settings
    const addWordRes = await app.request(`/api/v1/households/${syncCode}/custom-words`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ word: 'bưởi', hintSentence: 'Bà tách bưởi cho bé', category: 'Gia đình' }),
    });
    expect(addWordRes.status).toBe(201);
    const addedWord = (await addWordRes.json()) as { word: { id: string; ttsSpelling: string } };
    expect(addedWord.word.ttsSpelling).toBe('ư ơ i ươi. bờ ươi bươi. hỏi bưởi.');

    const patchSettings = await app.request(`/api/v1/households/${syncCode}/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dailyLimitMinutes: 20,
        audioSpeed: 1.0,
        teacherRegion: 'south',
        praiseRegion: 'north',
        teacherVolume: 1.35,
        praiseVolume: 0.9,
      }),
    });
    expect(patchSettings.status).toBe(200);
    const settingsBody = (await patchSettings.json()) as {
      settings: {
        dailyLimitMinutes: number;
        teacherRegion: string;
        praiseRegion: string;
        teacherVolume: number;
        praiseVolume: number;
      };
    };
    expect(settingsBody.settings.dailyLimitMinutes).toBe(20);
    expect(settingsBody.settings.teacherRegion).toBe('south');
    expect(settingsBody.settings.praiseRegion).toBe('north');
    expect(settingsBody.settings.teacherVolume).toBe(1.35);
    expect(settingsBody.settings.praiseVolume).toBe(0.9);

    const delWordRes = await app.request(`/api/v1/households/${syncCode}/custom-words/${addedWord.word.id}`, {
      method: 'DELETE',
    });
    expect(delWordRes.status).toBe(200);
  });

  it('returns 400 on invalid child age outside 3-6', async () => {
    const app = buildTestApp();
    const res = await app.request('/api/v1/households', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'An', ageYears: 9 }),
    });
    expect(res.status).toBe(400);
  });

  it('answers CORS for the native iOS shell origin but not for an unknown site', async () => {
    const app = createApiApp({
      repo: new MemoryRepository(),
      allowedOrigins: ['https://vanvui.example'],
    });
    const nativeRes = await app.request('/api/v1/health', {
      headers: { Origin: 'capacitor://localhost' },
    });
    expect(nativeRes.headers.get('access-control-allow-origin')).toBe('capacitor://localhost');

    const strangerRes = await app.request('/api/v1/health', {
      headers: { Origin: 'https://evil.example' },
    });
    expect(strangerRes.headers.get('access-control-allow-origin')).toBe('https://vanvui.example');
  });
});
