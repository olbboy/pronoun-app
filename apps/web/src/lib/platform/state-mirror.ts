/**
 * Keeps a native copy of the child's learning progress.
 * Web storage inside WKWebView lives in the app container, but the system may clear it under
 * storage pressure; UserDefaults (via Capacitor Preferences) is backed up with the app.
 */
export interface KeyValuePort {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}

export interface LocalStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Marks a key whose native copy could not be read, so the next launch asks the native store again. */
const pendingMarker = (key: string) => `${key}::restore-pending`;

export interface StateMirror {
  /** Copies native values into web storage for keys web storage lost. Returns the restored keys. */
  restoreMissing(): Promise<string[]>;
  /** Copies changed tracked keys from web storage to the native store. */
  flush(): Promise<void>;
}

export function createStateMirror(
  port: KeyValuePort,
  local: LocalStore,
  keys: readonly string[]
): StateMirror {
  const lastWritten = new Map<string, string>();
  /** Keys whose native copy is unknown this session: writing them could erase a real backup. */
  const unverified = new Set<string>();

  return {
    async restoreMissing() {
      const restored: string[] = [];
      for (const key of keys) {
        const pending = local.getItem(pendingMarker(key)) !== null;
        if (local.getItem(key) !== null && !pending) continue;
        let saved: string | null;
        try {
          saved = await port.get(key);
        } catch {
          // The app starts in its first-run state, but that state must not replace the backup:
          // hold back writes now and let the next launch prefer the native copy.
          unverified.add(key);
          local.setItem(pendingMarker(key), '1');
          continue;
        }
        local.removeItem(pendingMarker(key));
        if (saved === null) continue;
        local.setItem(key, saved);
        lastWritten.set(key, saved);
        restored.push(key);
      }
      return restored;
    },

    async flush() {
      for (const key of keys) {
        if (unverified.has(key)) continue;
        try {
          const value = local.getItem(key);
          if (value === null || lastWritten.get(key) === value) continue;
          await port.set(key, value);
          lastWritten.set(key, value);
        } catch {
          // Try again on the next flush.
        }
      }
    },
  };
}
