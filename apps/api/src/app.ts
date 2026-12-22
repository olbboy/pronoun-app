import { zValidator } from '@hono/zod-validator';
import { blendSyllable, spellSyllable } from '@vanvui/phonics-engine';
import {
  BlendRequestSchema,
  CreateHouseholdRequestSchema,
  CreateProfileRequestSchema,
  CustomWordInputSchema,
  SyncBatchRequestSchema,
  UpdateParentSettingsRequestSchema,
  UpdateProfileRequestSchema,
} from '@vanvui/shared-contracts';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { OPENAPI_SPEC } from './openapi.ts';
import type { StorageRepositoryPort } from './repositories/types.ts';

export interface AppDependencies {
  repo: StorageRepositoryPort;
  allowedOrigins?: string[];
}

export function createApiApp(deps: AppDependencies) {
  const app = new Hono();
  const allowed = deps.allowedOrigins ?? [];

  app.use(
    '*',
    cors({
      origin: (origin) => {
        if (!origin) return '*';
        if (allowed.length === 0 || allowed.includes('*') || allowed.includes(origin)) {
          return origin;
        }
        if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
          return origin;
        }
        // Native iOS shell (Capacitor serves the bundled app from this fixed origin)
        if (origin === 'capacitor://localhost') {
          return origin;
        }
        if (origin.endsWith('.workers.dev') || origin.endsWith('.pages.dev')) {
          return origin;
        }
        return allowed[0] ?? '';
      },
      allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type'],
      maxAge: 86400,
    })
  );

  app.use('*', async (c, next) => {
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  });

  app.get('/api/v1/health', (c) =>
    c.json({
      ok: true,
      service: 'van-vui-api',
      freeTierSafe: true,
      timestamp: new Date().toISOString(),
    })
  );

  app.get('/api/v1/openapi.json', (c) => c.json(OPENAPI_SPEC));

  // Phonics engine endpoints
  app.get('/api/v1/phonics/spell', (c) => {
    const word = c.req.query('word')?.trim();
    if (!word) {
      return c.json({ error: 'MISSING_WORD', message: 'Vui lòng cung cấp tham số word.' }, 400);
    }
    const syllables = word.split(/\s+/).filter(Boolean).slice(0, 6);
    const items = syllables.map((s) => spellSyllable(s));
    return c.json({
      word,
      syllables: items,
      displayText: items.map((i) => i.displayText).join(' · '),
      ttsText: items.map((i) => i.ttsText).join(' '),
    });
  });

  app.post('/api/v1/phonics/blend', zValidator('json', BlendRequestSchema), (c) => {
    const { onset, rime, tone } = c.req.valid('json');
    const result = blendSyllable(onset, rime, tone);
    return c.json(result);
  });

  // Households & profiles (anonymous Family Sync Code, zero PII)
  app.post('/api/v1/households', zValidator('json', CreateHouseholdRequestSchema), async (c) => {
    const input = c.req.valid('json');
    const bundle = await deps.repo.createHouseholdWithProfile(input);
    return c.json(bundle, 201);
  });

  app.get('/api/v1/households/:syncCode', async (c) => {
    const syncCode = c.req.param('syncCode');
    const bundle = await deps.repo.getHouseholdBySyncCode(syncCode);
    if (!bundle) {
      return c.json({ error: 'HOUSEHOLD_NOT_FOUND', message: 'Không tìm thấy Mã gia đình này.' }, 404);
    }
    return c.json(bundle);
  });

  app.post(
    '/api/v1/households/:syncCode/profiles',
    zValidator('json', CreateProfileRequestSchema),
    async (c) => {
      const syncCode = c.req.param('syncCode');
      const profile = await deps.repo.createProfile(syncCode, c.req.valid('json'));
      if (!profile) {
        return c.json({ error: 'HOUSEHOLD_NOT_FOUND', message: 'Không tìm thấy Mã gia đình.' }, 404);
      }
      return c.json({ profile }, 201);
    }
  );

  app.patch('/api/v1/profiles/:profileId', zValidator('json', UpdateProfileRequestSchema), async (c) => {
    const profileId = c.req.param('profileId');
    const updated = await deps.repo.updateProfile(profileId, c.req.valid('json'));
    if (!updated) {
      return c.json({ error: 'PROFILE_NOT_FOUND', message: 'Không tìm thấy hồ sơ bé.' }, 404);
    }
    return c.json({ profile: updated });
  });

  // Idempotent batched progress sync (protects Cloudflare Free Tier)
  app.post('/api/v1/profiles/:profileId/sync', zValidator('json', SyncBatchRequestSchema), async (c) => {
    const profileId = c.req.param('profileId');
    const result = await deps.repo.syncProfileBatch(profileId, c.req.valid('json'));
    if (!result) {
      return c.json({ error: 'PROFILE_NOT_FOUND', message: 'Không tìm thấy hồ sơ bé.' }, 404);
    }
    return c.json(result);
  });

  app.get('/api/v1/profiles/:profileId/dashboard', async (c) => {
    const profileId = c.req.param('profileId');
    const todayDate = c.req.query('date') ?? new Date().toISOString().slice(0, 10);
    const dashboard = await deps.repo.getProfileDashboard(profileId, todayDate);
    if (!dashboard) {
      return c.json({ error: 'PROFILE_NOT_FOUND', message: 'Không tìm thấy hồ sơ bé.' }, 404);
    }
    return c.json(dashboard);
  });

  // Custom family words (auto-spelled by SGK phonics engine)
  app.get('/api/v1/households/:syncCode/custom-words', async (c) => {
    const list = await deps.repo.listCustomWords(c.req.param('syncCode'));
    if (!list) {
      return c.json({ error: 'HOUSEHOLD_NOT_FOUND', message: 'Không tìm thấy Mã gia đình.' }, 404);
    }
    return c.json({ words: list });
  });

  app.post(
    '/api/v1/households/:syncCode/custom-words',
    zValidator('json', CustomWordInputSchema),
    async (c) => {
      const input = c.req.valid('json');
      const syllables = input.word.split(/\s+/).filter(Boolean).slice(0, 4);
      const spelled = syllables.map((s) => spellSyllable(s));
      const created = await deps.repo.addCustomWord(c.req.param('syncCode'), {
        word: input.word,
        hintSentence: input.hintSentence,
        category: input.category,
        displaySpelling: spelled.map((s) => s.displayText).join(' · '),
        ttsSpelling: spelled.map((s) => s.ttsText).join(' '),
      });
      if (!created) {
        return c.json({ error: 'HOUSEHOLD_NOT_FOUND', message: 'Không tìm thấy Mã gia đình.' }, 404);
      }
      return c.json({ word: created }, 201);
    }
  );

  app.delete('/api/v1/households/:syncCode/custom-words/:wordId', async (c) => {
    const deleted = await deps.repo.deleteCustomWord(c.req.param('syncCode'), c.req.param('wordId'));
    if (!deleted) {
      return c.json({ error: 'WORD_NOT_FOUND', message: 'Không tìm thấy từ cần xóa.' }, 404);
    }
    return c.json({ deleted: true });
  });

  // Parent settings
  app.get('/api/v1/households/:syncCode/settings', async (c) => {
    const settings = await deps.repo.getParentSettings(c.req.param('syncCode'));
    if (!settings) {
      return c.json({ error: 'HOUSEHOLD_NOT_FOUND', message: 'Không tìm thấy Mã gia đình.' }, 404);
    }
    return c.json({ settings });
  });

  app.patch(
    '/api/v1/households/:syncCode/settings',
    zValidator('json', UpdateParentSettingsRequestSchema),
    async (c) => {
      const updated = await deps.repo.updateParentSettings(c.req.param('syncCode'), c.req.valid('json'));
      if (!updated) {
        return c.json({ error: 'HOUSEHOLD_NOT_FOUND', message: 'Không tìm thấy Mã gia đình.' }, 404);
      }
      return c.json({ settings: updated });
    }
  );

  app.onError((err, c) => {
    console.error('[van-vui-api]', err);
    return c.json({ error: 'INTERNAL_ERROR', message: 'Có lỗi tạm thời xảy ra, vui lòng thử lại.' }, 500);
  });

  return app;
}
