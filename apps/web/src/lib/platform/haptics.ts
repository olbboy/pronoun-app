/**
 * Semantic haptics for learning moments. Components ask for a meaning ("success"), never a
 * hardware pattern, so the native adapter (Taptic Engine) and the web no-op stay swappable.
 */
export interface HapticAdapter {
  impact(style: 'light' | 'medium' | 'heavy'): void | Promise<void>;
  notification(type: 'success' | 'warning' | 'error'): void | Promise<void>;
  selection(): void | Promise<void>;
}

export interface Haptics {
  /** A wooden tile or button was pressed. */
  tap(): void;
  /** The highlighted choice changed (tabs, pickers, dock). */
  select(): void;
  /** The child answered correctly. */
  success(): void;
  /** Not quite right, try again. Gentle by design: never an "error" buzz for a preschooler. */
  retry(): void;
  /** A lesson or story was finished. */
  celebrate(): void;
  setEnabled(enabled: boolean): void;
}

/** Shortest gap the Taptic Engine renders as separate taps; faster calls only drain battery. */
const MIN_GAP_MS = 40;

export const NOOP_HAPTIC_ADAPTER: HapticAdapter = {
  impact: () => undefined,
  notification: () => undefined,
  selection: () => undefined,
};

export function createHaptics(
  adapter: HapticAdapter,
  options: { now?: () => number } = {}
): Haptics {
  const now = options.now ?? (() => performance.now());
  let enabled = true;
  let lastAt = Number.NEGATIVE_INFINITY;

  function fire(run: () => void | Promise<void>) {
    if (!enabled) return;
    const t = now();
    if (t - lastAt < MIN_GAP_MS) return;
    lastAt = t;
    try {
      const pending = run();
      if (pending && typeof pending.catch === 'function') {
        pending.catch(() => undefined);
      }
    } catch {
      // Haptics are decoration: a missing Taptic Engine must never break a lesson.
    }
  }

  return {
    tap: () => fire(() => adapter.impact('light')),
    select: () => fire(() => adapter.selection()),
    success: () => fire(() => adapter.notification('success')),
    retry: () => fire(() => adapter.notification('warning')),
    celebrate: () => fire(() => adapter.impact('heavy')),
    setEnabled: (next) => {
      enabled = next;
    },
  };
}
