import { describe, expect, it, vi } from 'vitest';
import { createHaptics, type HapticAdapter } from '../src/lib/platform/haptics';
import { resolveApiConfig, resolveEntryRoute, resolveShell } from '../src/lib/platform/runtime';
import { createStateMirror, type KeyValuePort } from '../src/lib/platform/state-mirror';
import { createTiltTracker, resolveScreenAngle } from '../src/lib/platform/tilt';
import { releaseRenderer, watchContextLoss } from '../src/lib/platform/webgl-guard';

describe('resolveShell', () => {
  it('reports the native shell when Capacitor runs inside the iOS app', () => {
    expect(
      resolveShell({ isNativePlatform: true, displayModeStandalone: false, navigatorStandalone: false })
    ).toBe('native');
  });

  it('reports an installed PWA from either the display-mode query or the legacy Safari flag', () => {
    expect(
      resolveShell({ isNativePlatform: false, displayModeStandalone: true, navigatorStandalone: false })
    ).toBe('pwa');
    expect(
      resolveShell({ isNativePlatform: false, displayModeStandalone: false, navigatorStandalone: true })
    ).toBe('pwa');
  });

  it('falls back to a plain browser tab', () => {
    expect(
      resolveShell({ isNativePlatform: false, displayModeStandalone: false, navigatorStandalone: false })
    ).toBe('browser');
  });
});

describe('resolveApiConfig', () => {
  it('keeps relative API calls on the web, where the origin proxies /api', () => {
    expect(resolveApiConfig({ envBase: undefined, shell: 'browser' })).toEqual({
      baseUrl: '',
      syncAvailable: true,
    });
    expect(resolveApiConfig({ envBase: '', shell: 'pwa' })).toEqual({ baseUrl: '', syncAvailable: true });
  });

  it('uses an absolute base URL as given, without a trailing slash', () => {
    expect(resolveApiConfig({ envBase: 'https://api.example.com/', shell: 'browser' })).toEqual({
      baseUrl: 'https://api.example.com',
      syncAvailable: true,
    });
    expect(resolveApiConfig({ envBase: ' https://api.example.com ', shell: 'native' })).toEqual({
      baseUrl: 'https://api.example.com',
      syncAvailable: true,
    });
  });

  it('turns sync off in the native shell when no absolute API URL was baked in', () => {
    // Under capacitor://localhost a relative /api/... request would return index.html, not JSON.
    expect(resolveApiConfig({ envBase: undefined, shell: 'native' })).toEqual({
      baseUrl: '',
      syncAvailable: false,
    });
    expect(resolveApiConfig({ envBase: '/api', shell: 'native' })).toEqual({
      baseUrl: '',
      syncAvailable: false,
    });
  });

  it('rejects a plain-http remote API in the native shell (App Transport Security)', () => {
    expect(resolveApiConfig({ envBase: 'http://api.example.com', shell: 'native' })).toEqual({
      baseUrl: '',
      syncAvailable: false,
    });
  });
});

describe('resolveEntryRoute', () => {
  it('shows the public landing page in a browser tab', () => {
    expect(resolveEntryRoute({ shell: 'browser', hasProfile: false })).toBeNull();
    expect(resolveEntryRoute({ shell: 'browser', hasProfile: true })).toBeNull();
  });

  it('skips the landing page inside the app: onboarding first, then the village', () => {
    expect(resolveEntryRoute({ shell: 'native', hasProfile: false })).toBe('/bat-dau');
    expect(resolveEntryRoute({ shell: 'native', hasProfile: true })).toBe('/hoc');
    expect(resolveEntryRoute({ shell: 'pwa', hasProfile: true })).toBe('/hoc');
  });
});

describe('createHaptics', () => {
  function fakeAdapter() {
    const calls: string[] = [];
    const adapter: HapticAdapter = {
      impact: (style) => calls.push(`impact:${style}`),
      notification: (type) => calls.push(`notification:${type}`),
      selection: () => calls.push('selection'),
    };
    return { adapter, calls };
  }

  it('maps learning moments to distinct native patterns', () => {
    const { adapter, calls } = fakeAdapter();
    let now = 0;
    const haptics = createHaptics(adapter, { now: () => now });
    haptics.tap();
    now += 100;
    haptics.select();
    now += 100;
    haptics.success();
    now += 100;
    haptics.retry();
    now += 100;
    haptics.celebrate();
    expect(calls).toEqual([
      'impact:light',
      'selection',
      'notification:success',
      'notification:warning',
      'impact:heavy',
    ]);
  });

  it('drops taps that arrive faster than the hardware can render them', () => {
    const { adapter, calls } = fakeAdapter();
    let now = 0;
    const haptics = createHaptics(adapter, { now: () => now });
    haptics.tap();
    now += 10;
    haptics.tap();
    now += 60;
    haptics.tap();
    expect(calls).toEqual(['impact:light', 'impact:light']);
  });

  it('stays silent when a parent turned haptics off, and never throws if the adapter fails', () => {
    const { adapter, calls } = fakeAdapter();
    const haptics = createHaptics(adapter, { now: () => 0 });
    haptics.setEnabled(false);
    haptics.success();
    expect(calls).toEqual([]);

    const broken = createHaptics(
      {
        impact: () => {
          throw new Error('no taptic engine');
        },
        notification: () => undefined,
        selection: () => undefined,
      },
      { now: () => 0 }
    );
    expect(() => broken.tap()).not.toThrow();
  });
});

describe('createStateMirror', () => {
  function fakePort(initial: Record<string, string> = {}) {
    const data = new Map(Object.entries(initial));
    const port: KeyValuePort = {
      get: async (key) => data.get(key) ?? null,
      set: async (key, value) => {
        data.set(key, value);
      },
    };
    return { port, data };
  }

  function fakeLocal(initial: Record<string, string> = {}) {
    const data = new Map(Object.entries(initial));
    return {
      data,
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
      removeItem: (key: string) => {
        data.delete(key);
      },
    };
  }

  it('restores learning progress when the system evicted web storage', async () => {
    const { port } = fakePort({ vanvui_state_v1: '{"profile":{"displayName":"Na"}}' });
    const local = fakeLocal();
    const mirror = createStateMirror(port, local, ['vanvui_state_v1']);
    const restored = await mirror.restoreMissing();
    expect(restored).toEqual(['vanvui_state_v1']);
    expect(local.getItem('vanvui_state_v1')).toBe('{"profile":{"displayName":"Na"}}');
  });

  it('never overwrites newer web storage with the native copy', async () => {
    const { port } = fakePort({ vanvui_state_v1: 'old' });
    const local = fakeLocal({ vanvui_state_v1: 'new' });
    const mirror = createStateMirror(port, local, ['vanvui_state_v1']);
    expect(await mirror.restoreMissing()).toEqual([]);
    expect(local.getItem('vanvui_state_v1')).toBe('new');
  });

  it('copies tracked keys to the native store and skips unchanged values', async () => {
    const { port, data } = fakePort();
    const setSpy = vi.spyOn(port, 'set');
    const local = fakeLocal({ vanvui_state_v1: 'a', unrelated: 'x' });
    const mirror = createStateMirror(port, local, ['vanvui_state_v1']);
    await mirror.flush();
    await mirror.flush();
    expect(data.get('vanvui_state_v1')).toBe('a');
    expect(data.has('unrelated')).toBe(false);
    expect(setSpy).toHaveBeenCalledTimes(1);
  });

  it('survives a native store that rejects', async () => {
    const port: KeyValuePort = {
      get: async () => {
        throw new Error('unavailable');
      },
      set: async () => {
        throw new Error('unavailable');
      },
    };
    const mirror = createStateMirror(port, fakeLocal({ vanvui_state_v1: 'a' }), ['vanvui_state_v1']);
    await expect(mirror.restoreMissing()).resolves.toEqual([]);
    await expect(mirror.flush()).resolves.toBeUndefined();
  });

  it('never replaces the native backup with a first-run state after a failed restore', async () => {
    const { port, data } = fakePort({ vanvui_state_v1: 'months-of-progress' });
    const local = fakeLocal();
    const realGet = port.get;

    // Launch 1: web storage was evicted and the native read fails once.
    port.get = async () => {
      throw new Error('bridge not ready');
    };
    const firstLaunch = createStateMirror(port, local, ['vanvui_state_v1']);
    await expect(firstLaunch.restoreMissing()).resolves.toEqual([]);
    local.setItem('vanvui_state_v1', 'fresh-first-run-state');
    await firstLaunch.flush();
    expect(data.get('vanvui_state_v1')).toBe('months-of-progress');

    // Launch 2: the native store answers again, so the backup wins over the first-run state.
    port.get = realGet;
    const secondLaunch = createStateMirror(port, local, ['vanvui_state_v1']);
    await expect(secondLaunch.restoreMissing()).resolves.toEqual(['vanvui_state_v1']);
    expect(local.getItem('vanvui_state_v1')).toBe('months-of-progress');

    // From here on the mirror works normally again.
    local.setItem('vanvui_state_v1', 'progress-plus-one-lesson');
    await secondLaunch.flush();
    expect(data.get('vanvui_state_v1')).toBe('progress-plus-one-lesson');
  });

  it('keeps what the child did when the failed read turns out to have had nothing to restore', async () => {
    const { port, data } = fakePort();
    const local = fakeLocal();
    const realGet = port.get;
    port.get = async () => {
      throw new Error('bridge not ready');
    };
    const firstLaunch = createStateMirror(port, local, ['vanvui_state_v1']);
    await firstLaunch.restoreMissing();
    local.setItem('vanvui_state_v1', 'first-lesson-done');

    port.get = realGet;
    const secondLaunch = createStateMirror(port, local, ['vanvui_state_v1']);
    await expect(secondLaunch.restoreMissing()).resolves.toEqual([]);
    expect(local.getItem('vanvui_state_v1')).toBe('first-lesson-done');
    await secondLaunch.flush();
    expect(data.get('vanvui_state_v1')).toBe('first-lesson-done');
  });
});

describe('createTiltTracker', () => {
  it('treats the way the child first holds the device as neutral', () => {
    const tracker = createTiltTracker({ rangeDeg: 20 });
    expect(tracker.update({ beta: 62, gamma: 3, screenAngle: 0 })).toEqual({ x: 0, y: 0 });
    const next = tracker.update({ beta: 72, gamma: 13, screenAngle: 0 });
    expect(next.x).toBeCloseTo(0.5);
    expect(next.y).toBeCloseTo(0.5);
  });

  it('clamps to the unit square', () => {
    const tracker = createTiltTracker({ rangeDeg: 20 });
    tracker.update({ beta: 45, gamma: 0, screenAngle: 0 });
    expect(tracker.update({ beta: 15, gamma: 30, screenAngle: 0 })).toEqual({ x: 1, y: -1 });
  });

  it('re-centres after the screen rotates', () => {
    const tracker = createTiltTracker({ rangeDeg: 20 });
    tracker.update({ beta: 60, gamma: 0, screenAngle: 0 });
    expect(tracker.update({ beta: 5, gamma: -50, screenAngle: 90 })).toEqual({ x: 0, y: 0 });
  });

  it('keeps "right is right" when an iPad is held in either landscape orientation', () => {
    // Screen angle 90: the device's bottom edge is on the right of the screen.
    const left = createTiltTracker({ rangeDeg: 25 });
    left.update({ beta: 0, gamma: -45, screenAngle: 90 });
    const a = left.update({ beta: 10, gamma: -50, screenAngle: 90 });
    expect(a.x).toBeCloseTo(0.4);
    expect(a.y).toBeCloseTo(0.2);
    // Opposite landscape (screen angle 270): both axes flip.
    const right = createTiltTracker({ rangeDeg: 25 });
    right.update({ beta: 0, gamma: 45, screenAngle: 270 });
    const b = right.update({ beta: -10, gamma: 50, screenAngle: 270 });
    expect(b.x).toBeCloseTo(0.4);
    expect(b.y).toBeCloseTo(0.2);
  });

  it('does not throw the light to the far corner when the sensor angles flip as a landscape device passes upright', () => {
    const tracker = createTiltTracker({ rangeDeg: 20 });
    tracker.update({ beta: 0, gamma: -80, screenAngle: 90 });
    const before = tracker.update({ beta: 0, gamma: -88, screenAngle: 90 });
    expect(before.y).toBeCloseTo(0.4);
    // Past upright the sensor reports the same pose with beta jumped by 180 and gamma mirrored.
    const flipped = tracker.update({ beta: 180, gamma: 88, screenAngle: 90 });
    expect(flipped.x).toBeCloseTo(before.x);
    expect(flipped.y).toBeCloseTo(before.y);
    // Leaning further the same way keeps moving the same way.
    const further = tracker.update({ beta: 180, gamma: 80, screenAngle: 90 });
    expect(further.y).toBeCloseTo(0.8);
  });

  it('returns the centre for missing sensor readings', () => {
    const tracker = createTiltTracker();
    expect(tracker.update({ beta: null, gamma: null, screenAngle: 0 })).toEqual({ x: 0, y: 0 });
  });
});

describe('resolveScreenAngle', () => {
  it('prefers the Screen Orientation API', () => {
    expect(resolveScreenAngle(90, -90)).toBe(90);
  });

  it('falls back to the legacy window.orientation on iOS 16.0 to 16.3', () => {
    expect(resolveScreenAngle(undefined, -90)).toBe(270);
    expect(resolveScreenAngle(undefined, 90)).toBe(90);
    expect(resolveScreenAngle(undefined, 180)).toBe(180);
  });

  it('assumes portrait when neither is available', () => {
    expect(resolveScreenAngle(undefined, undefined)).toBe(0);
  });
});

describe('webgl guard', () => {
  it('reports context loss and restoration, and asks WebKit to allow a restore', () => {
    const canvas = new EventTarget();
    const onLost = vi.fn();
    const onRestored = vi.fn();
    const stop = watchContextLoss(canvas, { onLost, onRestored });

    const lost = new Event('webglcontextlost', { cancelable: true });
    canvas.dispatchEvent(lost);
    expect(onLost).toHaveBeenCalledTimes(1);
    expect(lost.defaultPrevented).toBe(true);

    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(onRestored).toHaveBeenCalledTimes(1);

    stop();
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    expect(onLost).toHaveBeenCalledTimes(1);
  });

  it('frees the GPU context immediately instead of waiting for garbage collection', () => {
    const order: string[] = [];
    releaseRenderer({
      dispose: () => order.push('dispose'),
      forceContextLoss: () => order.push('forceContextLoss'),
    });
    expect(order).toEqual(['dispose', 'forceContextLoss']);
  });

  it('tolerates a renderer whose context is already gone', () => {
    expect(() =>
      releaseRenderer({
        dispose: () => undefined,
        forceContextLoss: () => {
          throw new Error('context already lost');
        },
      })
    ).not.toThrow();
    expect(() => releaseRenderer(null)).not.toThrow();
  });

  it('keeps the context of a canvas still on the page, because the next renderer is handed that same canvas', () => {
    const order: string[] = [];
    releaseRenderer({
      dispose: () => order.push('dispose'),
      forceContextLoss: () => order.push('forceContextLoss'),
      domElement: { isConnected: true },
    });
    expect(order).toEqual(['dispose']);
  });

  it('frees the context of a canvas that has left the page', () => {
    const order: string[] = [];
    releaseRenderer({
      dispose: () => order.push('dispose'),
      forceContextLoss: () => order.push('forceContextLoss'),
      domElement: { isConnected: false },
    });
    expect(order).toEqual(['dispose', 'forceContextLoss']);
  });
});
