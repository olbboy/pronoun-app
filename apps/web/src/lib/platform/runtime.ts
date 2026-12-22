/**
 * Pure runtime decisions for the three places Vần Vui runs:
 * a browser tab, an installed PWA, and the native iOS shell (Capacitor + WKWebView).
 * No DOM or Capacitor imports here so the rules stay unit-testable.
 */
export type Shell = 'native' | 'pwa' | 'browser';

export interface ShellProbe {
  /** `Capacitor.isNativePlatform()` */
  isNativePlatform: boolean;
  /** `matchMedia('(display-mode: standalone)').matches` */
  displayModeStandalone: boolean;
  /** Legacy `navigator.standalone` that iOS Safari still sets for Home Screen web apps */
  navigatorStandalone: boolean;
}

export function resolveShell(probe: ShellProbe): Shell {
  if (probe.isNativePlatform) return 'native';
  if (probe.displayModeStandalone || probe.navigatorStandalone) return 'pwa';
  return 'browser';
}

export interface ApiConfig {
  /** Prefix for every `/api/v1/...` call; empty means "same origin". */
  baseUrl: string;
  /** False when no server can be reached by design, so the app stays local-only. */
  syncAvailable: boolean;
}

/**
 * On the web the page origin serves or proxies `/api`, so a relative base works.
 * Inside the native shell the origin is `capacitor://localhost`, where any path without a file
 * extension returns `index.html`; only an absolute HTTPS URL baked in at build time can sync.
 */
export function resolveApiConfig(input: { envBase: string | undefined; shell: Shell }): ApiConfig {
  const base = (input.envBase ?? '').trim().replace(/\/+$/, '');
  if (input.shell !== 'native') {
    return { baseUrl: base, syncAvailable: true };
  }
  if (/^https:\/\/[^/]+/i.test(base)) {
    return { baseUrl: base, syncAvailable: true };
  }
  return { baseUrl: '', syncAvailable: false };
}

/**
 * The public landing page sells the app to parents in a browser. Once installed (App Store build
 * or Home Screen PWA) a child should land straight in the learning world, or in onboarding first.
 * Returns `null` when the landing page itself should render.
 */
export function resolveEntryRoute(input: { shell: Shell; hasProfile: boolean }): string | null {
  if (input.shell === 'browser') return null;
  return input.hasProfile ? '/hoc' : '/bat-dau';
}
