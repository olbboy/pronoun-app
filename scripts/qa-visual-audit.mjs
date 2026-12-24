#!/usr/bin/env node
/**
 * Vần Vui — Full-Stack Integration + Multi-Viewport Visual/Mobile/A11y QA Auditor
 * Uses Node 24 built-in WebSocket + local Chrome/Chromium (zero extra npm deps).
 *
 * Usage:
 *   node scripts/qa-visual-audit.mjs [--round 1] [--web http://127.0.0.1:4173] [--api http://127.0.0.1:8787]
 *   node scripts/qa-visual-audit.mjs --matrix ios [--only /hoc,/ghep-van]
 *     (every route at iPhone portrait/landscape + iPad portrait/landscape/Split View, touch emulated)
 *
 * Exit code 0 = ALL integration, console, network, overflow, font, image & touch-target checks PASS!
 */

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const opts = {
    round: '1',
    web: 'http://127.0.0.1:4173',
    api: 'http://127.0.0.1:8787',
    out: null,
    matrix: 'default',
    only: null,
  };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--round') opts.round = argv[++i] ?? '1';
    else if (argv[i] === '--web') opts.web = argv[++i] ?? opts.web;
    else if (argv[i] === '--api') opts.api = argv[++i] ?? opts.api;
    else if (argv[i] === '--out') opts.out = argv[++i] ?? opts.out;
    else if (argv[i] === '--matrix') opts.matrix = argv[++i] ?? opts.matrix;
    else if (argv[i] === '--only') opts.only = (argv[++i] ?? '').split(',').filter(Boolean);
  }
  return opts;
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ].filter(Boolean);
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  throw new Error('Could not find Chrome/Chromium binary. Set CHROME_PATH.');
}

async function launchChrome(chromePath, profileDir) {
  const proc = spawn(
    chromePath,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--hide-scrollbars',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  );

  const wsUrl = await new Promise((ok, fail) => {
    let buf = '';
    const timer = setTimeout(() => fail(new Error('Chrome DevTools did not start in 20s')), 20000);
    proc.stderr.on('data', (chunk) => {
      buf += chunk.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) {
        clearTimeout(timer);
        ok(m[1]);
      }
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      fail(new Error(`Chrome exited early with code ${code}`));
    });
  });

  return { proc, wsUrl };
}

async function connectCdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let nextId = 1;
  const pending = new Map();
  const listeners = [];

  ws.onmessage = (ev) => {
    const msg = JSON.parse(String(ev.data));
    if (msg.id && pending.has(msg.id)) {
      const { ok, fail } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) fail(new Error(msg.error.message));
      else ok(msg.result);
    } else if (msg.method) {
      for (const l of listeners) l(msg);
    }
  };

  await new Promise((ok, fail) => {
    ws.onopen = ok;
    ws.onerror = () => fail(new Error('Failed to connect to Chrome CDP WebSocket'));
  });

  const send = (method, params = {}, sessionId) =>
    new Promise((ok, fail) => {
      const id = nextId++;
      pending.set(id, { ok, fail });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });

  return {
    send,
    on: (fn) => listeners.push(fn),
    close: () => ws.close(),
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function verifyFullStackD1Integration(apiBase) {
  const checks = [];
  const assert = (name, cond, detail = '') => {
    checks.push({ name, pass: Boolean(cond), detail });
    if (!cond) throw new Error(`D1 Integration failed [${name}]: ${detail}`);
  };

  // 1. Health
  const hRes = await fetch(`${apiBase}/api/v1/health`);
  const hJson = await hRes.json();
  assert('health_ok', hRes.ok && hJson.ok === true && hJson.freeTierSafe === true, JSON.stringify(hJson));

  // 2. Create Household + Child Profile in real local D1
  const cRes = await fetch(`${apiBase}/api/v1/households`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'parent', displayName: 'Mít', ageYears: 4, avatarId: 'ga-nang' }),
  });
  const cJson = await cRes.json();
  assert('create_household_d1', cRes.status === 201 && Boolean(cJson.household?.syncCode), JSON.stringify(cJson));
  const syncCode = cJson.household.syncCode;
  const profileId = cJson.profiles[0].id;

  // 3. Idempotent Batch Sync to real D1
  const sessionId = `sess_qa_${Date.now()}`;
  const syncPayload = {
    activeDate: '2026-12-20',
    sessions: [
      {
        id: sessionId,
        lessonId: 'stage-1-1',
        starsEarned: 3,
        accuracyPct: 100,
        durationSec: 95,
        wordsPracticed: ['ba', 'bà', 'cá'],
        completedAt: '2026-12-20T02:25:00.000Z',
      },
    ],
    masteryUpdates: [
      {
        itemKey: 'a',
        itemType: 'letter',
        box: 3,
        correctCount: 3,
        attemptCount: 3,
        nextReviewAt: '2026-12-23T02:25:00.000Z',
        updatedAt: '2026-12-20T02:25:00.000Z',
      },
      {
        itemKey: 'b',
        itemType: 'letter',
        box: 3,
        correctCount: 3,
        attemptCount: 3,
        nextReviewAt: '2026-12-23T02:25:00.000Z',
        updatedAt: '2026-12-20T02:25:00.000Z',
      },
    ],
  };

  const s1 = await (
    await fetch(`${apiBase}/api/v1/profiles/${profileId}/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(syncPayload),
    })
  ).json();
  const s2 = await (
    await fetch(`${apiBase}/api/v1/profiles/${profileId}/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(syncPayload),
    })
  ).json();
  assert(
    'idempotent_sync_d1',
    s1.acceptedSessions === 1 && s1.profile.totalStars === 3 && s2.acceptedSessions === 0 && s2.profile.totalStars === 3,
    `s1=${JSON.stringify(s1)} s2=${JSON.stringify(s2)}`
  );

  // 4. Custom family word auto-spelled & persisted in D1
  const cwRes = await fetch(`${apiBase}/api/v1/households/${syncCode}/custom-words`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ word: 'bưởi', hintSentence: 'Quả bưởi vườn ông', category: 'Gia đình' }),
  });
  const cwJson = await cwRes.json();
  assert(
    'custom_word_d1',
    cwRes.status === 201 && cwJson.word?.ttsSpelling === 'ư ơ i ươi. bờ ươi bươi. hỏi bưởi.',
    JSON.stringify(cwJson)
  );

  // 5. Settings update persisted in D1
  const stRes = await fetch(`${apiBase}/api/v1/households/${syncCode}/settings`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dailyLimitMinutes: 20 }),
  });
  const stJson = await stRes.json();
  assert('settings_patch_d1', stRes.ok && stJson.settings?.dailyLimitMinutes === 20, JSON.stringify(stJson));

  // 6. Hydrate household & dashboard back from D1
  const hhJson = await (await fetch(`${apiBase}/api/v1/households/${syncCode}`)).json();
  const dashJson = await (await fetch(`${apiBase}/api/v1/profiles/${profileId}/dashboard?date=2026-12-20`)).json();
  assert(
    'hydrate_dashboard_d1',
    hhJson.customWords.length === 1 && dashJson.kpis.totalStars === 3 && dashJson.kpis.masteredPhonemesCount === 2,
    JSON.stringify(dashJson.kpis)
  );

  return { checks, syncCode, profile: s1.profile, customWords: hhJson.customWords, settings: stJson.settings, sessions: dashJson.recentSessions, mastery: dashJson.mastery };
}

const ROUTES = [
  { slug: 'landing', path: '/', viewports: [[375, 812], [390, 844], [768, 1024], [820, 1180], [1024, 768], [1440, 900]] },
  { slug: 'onboarding', path: '/bat-dau', viewports: [[390, 844], [820, 1180], [1440, 900]] },
  { slug: 'learning-map', path: '/hoc', viewports: [[375, 812], [390, 844], [768, 1024], [820, 1180], [1024, 768], [1440, 900]] },
  { slug: 'learning-map-sgk', path: '/hoc?track=sgk_full', viewports: [[390, 844], [820, 1180], [1440, 900]] },
  { slug: 'workshop-parallax', path: '/xuong-3d', viewports: [[390, 844], [820, 1180], [1024, 768], [1440, 900]] },
  { slug: 'workshop-ocean', path: '/xuong-3d', clickSelector: '[data-testid="tab-ocean"]', viewports: [[390, 844], [1440, 900]] },
  { slug: 'workshop-pavilion', path: '/xuong-3d', clickSelector: '[data-testid="tab-pavilion"]', viewports: [[390, 844], [1440, 900]] },
  { slug: 'workshop-toys', path: '/xuong-3d', clickSelector: '[data-testid="tab-toys"]', viewports: [[390, 844], [1440, 900]] },
  { slug: 'workshop-studio', path: '/xuong-3d', clickSelector: '[data-testid="tab-studio"]', viewports: [[390, 844], [1440, 900]] },
  { slug: 'reading-corner', path: '/tap-doc', viewports: [[390, 844], [820, 1180], [1024, 768], [1440, 900]] },
  { slug: 'reading-td02-trackA', path: '/tap-doc', clickSelector: '[data-testid="reading-td-02"]', viewports: [[390, 844], [1440, 900]] },
  { slug: 'reading-trang-sang', path: '/tap-doc', clickSelector: '[data-testid="reading-trang-sang"]', viewports: [[390, 844], [1440, 900]] },
  { slug: 'reading-ethics', path: '/tap-doc', clickSelector: '[data-testid="tab-ethics"]', viewports: [[390, 844], [820, 1180], [1440, 900]] },
  { slug: 'reading-stories', path: '/tap-doc', clickSelector: '[data-testid="tab-stories"]', viewports: [[390, 844], [820, 1180], [1440, 900]] },
  { slug: 'reading-riddles', path: '/tap-doc', clickSelector: '[data-testid="tab-riddles"]', viewports: [[390, 844], [1440, 900]] },
  { slug: 'lesson-stage-1-1', path: '/bai-hoc/stage-1-1', viewports: [[390, 844], [820, 1180], [1440, 900]] },
  { slug: 'lesson-stage-5-4', path: '/bai-hoc/stage-5-4', viewports: [[390, 844], [1440, 900]] },
  { slug: 'lesson-stage-1-review', path: '/bai-hoc/stage-1-review', viewports: [[390, 844], [1440, 900]] },
  { slug: 'lesson-stage-6-1', path: '/bai-hoc/stage-6-1', viewports: [[390, 844], [1440, 900]] },
  { slug: 'lesson-sgk-096', path: '/bai-hoc/sgk-096', viewports: [[390, 844], [1440, 900]] },
  { slug: 'lesson-sgk-121', path: '/bai-hoc/sgk-121', viewports: [[390, 844], [1440, 900]] },
  { slug: 'blending-lab', path: '/ghep-van', viewports: [[390, 844], [820, 1180], [1024, 768], [1440, 900]] },
  { slug: 'tone-playground', path: '/thanh-dieu', viewports: [[390, 844], [820, 1180], [1440, 900]] },
  { slug: 'letter-garden', path: '/kho-chu', viewports: [[390, 844], [820, 1180], [1440, 900]] },
  { slug: 'poem-field', path: '/dong-tho', viewports: [[375, 812], [390, 844], [768, 1024], [820, 1180], [1024, 768], [1440, 900]] },
  { slug: 'poem-field-la', path: '/dong-tho?tuoi=5-6', viewports: [[390, 844], [820, 1180], [1440, 900]] },
  { slug: 'poem-listen', path: '/dong-tho/dung-dang', viewports: [[375, 812], [390, 844], [820, 1180], [1024, 768], [1440, 900]] },
  { slug: 'poem-listen-long', path: '/dong-tho/oc-sen-di-hoc', viewports: [[390, 844], [820, 1180], [1440, 900]] },
  { slug: 'poem-beat', path: '/dong-tho/trong-dam', clickSelector: '[data-testid="way-nhip"]', viewports: [[390, 844], [820, 1180], [1440, 900]] },
  { slug: 'poem-recall', path: '/dong-tho/thang-bom', clickSelector: '[data-testid="way-nho"]', viewports: [[390, 844], [820, 1180], [1440, 900]] },
  { slug: 'parent-corner', path: '/phu-huynh', allowedSources: ['1990'], // the year of a book on the parents' poem shelf
    viewports: [[390, 844], [820, 1180], [1440, 900]] },
];

/**
 * iOS device matrix (CSS px): iPhone 17 portrait + landscape, iPad (A16) portrait + landscape,
 * and an iPad landscape half-width Split View / Stage Manager window.
 */
const IOS_VIEWPORTS = [
  [393, 852],
  [852, 393],
  [820, 1180],
  [1180, 820],
  [590, 820],
];

async function auditPageInBrowser(cdp, sessionId, url, viewport, outShotPath, seedScript, clickSelector = null, touch = false) {
  const [width, height] = viewport;
  const consoleErrors = [];
  const failedRequests = [];

  const listener = (msg) => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(msg.params.exceptionDetails?.text ?? 'Runtime exception');
    } else if (msg.method === 'Console.messageAdded' && msg.params.message?.level === 'error') {
      consoleErrors.push(msg.params.message.text);
    } else if (msg.method === 'Network.responseReceived') {
      const status = msg.params.response?.status ?? 200;
      const reqUrl = msg.params.response?.url ?? '';
      if (status >= 400 && !reqUrl.includes('favicon.ico')) {
        failedRequests.push(`${status} ${reqUrl}`);
      }
    }
  };
  cdp.on(listener);

  await cdp.send(
    'Emulation.setDeviceMetricsOverride',
    { width, height, deviceScaleFactor: 2, mobile: touch ? true : width < 768 },
    sessionId
  );
  await cdp.send(
    'Emulation.setTouchEmulationEnabled',
    touch ? { enabled: true, maxTouchPoints: 5 } : { enabled: false },
    sessionId
  );

  await cdp.send('Page.navigate', { url }, sessionId);
  await sleep(1100);

  if (seedScript) {
    await cdp.send('Runtime.evaluate', { expression: seedScript, awaitPromise: false }, sessionId);
    await cdp.send('Page.reload', {}, sessionId);
    await sleep(1100);
  }

  if (clickSelector) {
    await cdp.send(
      'Runtime.evaluate',
      {
        expression: `(() => {
          const el = document.querySelector(${JSON.stringify(clickSelector)});
          if (el) {
            el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, isPrimary: true }));
            el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
            el.click();
          }
        })()`,
        awaitPromise: false,
      },
      sessionId
    );
    await sleep(1650);
  }

  // Wait for webfonts and images to settle
  const evalRes = await cdp.send(
    'Runtime.evaluate',
    {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        await document.fonts.ready;
        const loadedFonts = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, ''));
        const imgs = [...document.querySelectorAll('img')];
        const brokenImgs = imgs
          .filter((img) => {
            const cs = getComputedStyle(img);
            return cs.display !== 'none' && (!img.complete || img.naturalWidth === 0);
          })
          .map((img) => img.getAttribute('src'));

        const scrollW = document.documentElement.scrollWidth;
        const innerW = window.innerWidth;
        const overflowPx = Math.max(0, scrollW - innerW);

        const interactive = [...document.querySelectorAll('button, a, input, [role="tab"]')].filter((el) => {
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerW;
        });

        const smallTargets = interactive
          .filter((el) => {
            const r = el.getBoundingClientRect();
            // Skip inline text footer links
            if (el.closest('footer') || el.closest('header nav')) return false;
            return Math.min(r.width, r.height) < 36;
          })
          .map((el) => ({
            tag: el.tagName.toLowerCase(),
            text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 30),
            w: Math.round(el.getBoundingClientRect().width),
            h: Math.round(el.getBoundingClientRect().height),
          }));

        const h1 = document.querySelector('h1');
        const h1Text = h1 ? h1.innerText.trim().slice(0, 60) : '';

        const bodyText = document.body.innerText || '';
        const forbiddenRe = /\\b(SGK|GDPT|1990|1996|2018|#p=19|thuongmaitruongxua|Kết nối tri thức|Bộ GD|Blender|Nano Banana|WebGL2?|Parallax|2\\.5D|GLB|PBR|Gerstner|Vbee|Cloudflare|Playpen Sans|Andika|marimba)\\b|tầng Z2|khuyết âm đầu|sóng âm địa chấn|tr\\.\\s*\\d+/gi;
        const sourceLeaks = [...bodyText.matchAll(forbiddenRe)].map((m) => m[0]).slice(0, 8);

        const smallInputs = [...document.querySelectorAll('input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]), select, textarea')]
          .filter((el) => {
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden') return false;
            return parseFloat(cs.fontSize) < 16;
          })
          .map((el) => ({
            tag: el.tagName.toLowerCase(),
            fontSize: getComputedStyle(el).fontSize,
            placeholder: el.getAttribute('placeholder') || el.getAttribute('aria-label') || '',
          }));

        const canvases = [...document.querySelectorAll('canvas')].map((c) => ({
          cssW: Math.round(c.clientWidth),
          cssH: Math.round(c.clientHeight),
          bufW: c.width,
          bufH: c.height,
        }));

        return {
          title: document.title,
          h1Text,
          overflowPx,
          scrollHeight: document.documentElement.scrollHeight,
          loadedFonts: [...new Set(loadedFonts)],
          totalImgs: imgs.length,
          brokenImgs,
          smallTargets,
          smallInputs,
          sourceLeaks,
          canvases,
        };
      })()`,
    },
    sessionId
  );

  const metrics = evalRes.result.value;

  // Capture crisp full-page (or capped 4500px) screenshot
  const shotHeight = Math.min(metrics.scrollHeight, 4500);
  const shot = await cdp.send(
    'Page.captureScreenshot',
    {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width, height: shotHeight, scale: 1 },
    },
    sessionId
  );
  writeFileSync(outShotPath, Buffer.from(shot.data, 'base64'));

  return {
    ...metrics,
    consoleErrors,
    failedRequests,
    screenshot: outShotPath,
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const iosMatrix = opts.matrix === 'ios';
  const outDir = opts.out
    ? resolve(opts.out)
    : resolve(ROOT, `qa-artifacts/${iosMatrix ? 'ios-' : ''}round-${opts.round}`);
  mkdirSync(outDir, { recursive: true });

  console.log(`\n=== [1/2] Live Full-Stack Cloudflare D1 Integration (${opts.api}) ===`);
  const d1Result = await verifyFullStackD1Integration(opts.api);
  console.log(`✅ All ${d1Result.checks.length} live D1 integration assertions PASSED (syncCode: ${d1Result.syncCode})`);

  console.log(`\n=== [2/2] Multi-Viewport Visual, Mobile & A11y Audit (Round ${opts.round}) ===`);
  const chromePath = findChrome();
  const profileDir = mkdtempSync(join(tmpdir(), 'vanvui-qa-'));
  const { proc, wsUrl } = await launchChrome(chromePath, profileDir);
  const cdp = await connectCdp(wsUrl);

  const report = { round: opts.round, apiSyncCode: d1Result.syncCode, results: [], errors: [] };

  try {
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Network.enable', {}, sessionId);
    await cdp.send('Runtime.enable', {}, sessionId);
    await cdp.send('Console.enable', {}, sessionId);

    const masteryMap = {};
    for (const m of d1Result.mastery) masteryMap[m.itemKey] = m;
    const seededState = {
      syncCode: d1Result.syncCode,
      role: 'parent',
      profile: d1Result.profile,
      settings: d1Result.settings,
      mastery: masteryMap,
      sessions: d1Result.sessions,
      pendingSessions: [],
      customWords: d1Result.customWords,
      completedLessons: { 'stage-1-1': 3, 'sgk-001': 3, 'sgk-002': 3 },
      curriculumTrack: 'preschool',
      muted: false,
      sessionStartMs: Date.now(),
      lastSyncedAt: new Date().toISOString(),
    };

    const seedJs = `
      localStorage.setItem('vanvui_state_v1', ${JSON.stringify(JSON.stringify(seededState))});
      sessionStorage.setItem('vanvui_parent_unlocked', '1');
    `;

    let seededOnce = false;
    const routes = opts.only ? ROUTES.filter((r) => opts.only.includes(r.path) || opts.only.includes(r.slug)) : ROUTES;
    if (routes.length === 0) {
      throw new Error(`--only matched no route: ${opts.only.join(', ')}`);
    }
    for (const route of routes) {
      for (const vp of iosMatrix ? IOS_VIEWPORTS : route.viewports) {
        const [w, h] = vp;
        const shotPath = join(outDir, `${route.slug}-${w}x${h}.png`);
        const res = await auditPageInBrowser(
          cdp,
          sessionId,
          `${opts.web}${route.path}`,
          vp,
          shotPath,
          !seededOnce ? seedJs : null,
          route.clickSelector ?? null,
          iosMatrix
        );
        seededOnce = true;
        res.sourceLeaks = (res.sourceLeaks ?? []).filter((leak) => !route.allowedSources?.includes(leak));

        const hasError =
          res.overflowPx > 0 ||
          res.brokenImgs.length > 0 ||
          res.consoleErrors.length > 0 ||
          res.failedRequests.length > 0 ||
          res.smallTargets.length > 0 ||
          (res.smallInputs && res.smallInputs.length > 0) ||
          (res.sourceLeaks && res.sourceLeaks.length > 0);

        report.results.push({ route: route.path, viewport: `${w}x${h}`, ...res });
        const statusIcon = hasError ? '❌' : '✅';
        const canvasTag = res.canvases?.length ? ` gl=${res.canvases[0].bufW}x${res.canvases[0].bufH}` : '';
        console.log(
          `${statusIcon} ${route.path.padEnd(20)} ${`${w}x${h}`.padEnd(10)} overflow=${res.overflowPx}px imgs=${res.totalImgs} broken=${res.brokenImgs.length} smallTargets=${res.smallTargets.length} smallInputs=${res.smallInputs?.length ?? 0} leaks=${res.sourceLeaks?.length ?? 0} netErr=${res.failedRequests.length}${canvasTag} fonts=[${res.loadedFonts.join(',')}]`
        );

        if (hasError) {
          report.errors.push({
            route: route.path,
            viewport: `${w}x${h}`,
            overflowPx: res.overflowPx,
            brokenImgs: res.brokenImgs,
            smallTargets: res.smallTargets,
            smallInputs: res.smallInputs,
            sourceLeaks: res.sourceLeaks,
            consoleErrors: res.consoleErrors,
            failedRequests: res.failedRequests,
          });
        }
      }
    }
  } finally {
    cdp.close();
    proc.kill('SIGKILL');
    await sleep(180);
    try {
      rmSync(profileDir, { recursive: true, force: true });
    } catch {
      // Ignore macOS Chrome lock race on tmpdir cleanup
    }
  }

  writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2), 'utf8');
  console.log(`\nReport saved to ${join(outDir, 'report.json')}`);

  if (report.errors.length > 0) {
    console.error(`\nFound ${report.errors.length} screen/viewport error(s):`);
    console.error(JSON.stringify(report.errors, null, 2));
    process.exit(1);
  }
  console.log('\n🎉 ALL visual, mobile, font, asset, touch-target & D1 integration checks PASSED!');
  // Kept-alive connections would hold the process open for minutes.
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
