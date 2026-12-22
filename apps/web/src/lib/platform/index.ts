import { Capacitor } from '@capacitor/core';
import { createHaptics, NOOP_HAPTIC_ADAPTER, type HapticAdapter } from './haptics';
import { resolveApiConfig, resolveEntryRoute, resolveShell, type Shell } from './runtime';
import { createStateMirror, type StateMirror } from './state-mirror';

/**
 * Deep module: the single seam between Vần Vui and the device it runs on.
 * Components import `platform`, `haptics` and `apiConfig` from here and never touch a Capacitor
 * plugin directly, so the web/PWA build and the iOS shell share one codebase.
 */

const hasWindow = typeof window !== 'undefined';

const shell: Shell = resolveShell({
  isNativePlatform: Capacitor.isNativePlatform(),
  displayModeStandalone: hasWindow && window.matchMedia('(display-mode: standalone)').matches,
  navigatorStandalone:
    hasWindow && (window.navigator as Navigator & { standalone?: boolean }).standalone === true,
});

export const platform = {
  shell,
  isNative: shell === 'native',
  /** 'ios' | 'android' | 'web' as reported by Capacitor */
  os: Capacitor.getPlatform(),
  entryRoute: (hasProfile: boolean) => resolveEntryRoute({ shell, hasProfile }),
} as const;

export const apiConfig = resolveApiConfig({
  envBase: import.meta.env.VITE_API_BASE_URL as string | undefined,
  shell,
});

/** Web storage keys that hold a child's progress and must survive storage eviction. */
const MIRRORED_KEYS = ['vanvui_state_v1', 'vanvui_audio_rate_v2'] as const;

function nativeHapticAdapter(): HapticAdapter {
  const ready = import('@capacitor/haptics');
  return {
    impact: async (style) => {
      const { Haptics, ImpactStyle } = await ready;
      const styles = { light: ImpactStyle.Light, medium: ImpactStyle.Medium, heavy: ImpactStyle.Heavy };
      await Haptics.impact({ style: styles[style] });
    },
    notification: async (type) => {
      const { Haptics, NotificationType } = await ready;
      const types = {
        success: NotificationType.Success,
        warning: NotificationType.Warning,
        error: NotificationType.Error,
      };
      await Haptics.notification({ type: types[type] });
    },
    selection: async () => {
      const { Haptics } = await ready;
      await Haptics.selectionStart();
      await Haptics.selectionChanged();
      await Haptics.selectionEnd();
    },
  };
}

/** Android browsers can vibrate; iOS Safari cannot, so this is a no-op there. */
function webHapticAdapter(): HapticAdapter {
  if (!hasWindow || typeof navigator.vibrate !== 'function') return NOOP_HAPTIC_ADAPTER;
  // Browsers block (and log) a vibration requested before the person has touched the page.
  const vibrate = (pattern: number | number[]) => {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    navigator.vibrate(pattern);
  };
  return {
    impact: (style) => vibrate(style === 'heavy' ? 22 : style === 'medium' ? 14 : 8),
    notification: (type) => vibrate(type === 'success' ? [10, 40, 14] : [14, 60, 14]),
    selection: () => vibrate(6),
  };
}

export const haptics = createHaptics(platform.isNative ? nativeHapticAdapter() : webHapticAdapter());

type LifecycleEvent = 'pause' | 'resume';
const lifecycleListeners = new Set<(event: LifecycleEvent) => void>();

/** Subscribe to the app going to the background or returning. Returns an unsubscribe function. */
export function onAppLifecycle(listener: (event: LifecycleEvent) => void): () => void {
  lifecycleListeners.add(listener);
  return () => lifecycleListeners.delete(listener);
}

function emitLifecycle(event: LifecycleEvent) {
  for (const listener of lifecycleListeners) listener(event);
}

let mirror: StateMirror | null = null;
let splashHidden = false;

/**
 * Runs once before React mounts. In the native shell it restores mirrored progress first, so the
 * store's synchronous `localStorage` read already sees it.
 */
export async function initPlatform(): Promise<void> {
  if (!hasWindow) return;
  const root = document.documentElement;
  root.dataset.shell = shell;
  root.dataset.os = platform.os;

  document.addEventListener('visibilitychange', () => {
    emitLifecycle(document.visibilityState === 'hidden' ? 'pause' : 'resume');
  });

  if (!platform.isNative) return;

  // An app has no browser chrome: long-press menus and pinch zoom only confuse a preschooler.
  window.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('gesturestart', (event) => event.preventDefault());

  // Safety net, armed before anything can stall: a script error or a silent native bridge must
  // never leave a child staring at the splash screen.
  window.setTimeout(() => void hideSplash(), 3500);

  try {
    const { Preferences } = await import('@capacitor/preferences');
    mirror = createStateMirror(
      {
        // A bridge that never answers counts as a failed read, which the mirror handles safely.
        get: (key) =>
          Promise.race([
            Preferences.get({ key }).then((result) => result.value),
            new Promise<never>((_, reject) => {
              window.setTimeout(() => reject(new Error('native store timed out')), 2500);
            }),
          ]),
        set: (key, value) => Preferences.set({ key, value }),
      },
      window.localStorage,
      MIRRORED_KEYS
    );
    await mirror.restoreMissing();
    onAppLifecycle((event) => {
      if (event === 'pause') void mirror?.flush();
    });
    window.setInterval(() => void mirror?.flush(), 20_000);
  } catch {
    // Without the native store the app still runs on web storage alone.
  }
}

async function hideSplash() {
  if (splashHidden || !platform.isNative) return;
  splashHidden = true;
  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    await SplashScreen.hide({ fadeOutDuration: 220 });
  } catch {
    // The launch storyboard hides itself if the plugin is unavailable.
  }
}

/** Call after the first real screen has painted; fades out the native launch screen. */
export function markAppReady() {
  if (!hasWindow || !platform.isNative) return;
  const reveal = () =>
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => void hideSplash()));
  if (document.fonts?.ready) {
    void document.fonts.ready.then(reveal, reveal);
  } else {
    reveal();
  }
}
