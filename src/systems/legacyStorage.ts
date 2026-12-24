import { SAVE_KEY, SETTINGS_KEY, TUNING_KEY } from '@/config/game';

/**
 * Carries browser data over from the key names used before this game had its
 * own. These old names are kept only so that nobody loses progress or settings.
 */
interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Each reader returns the text to store under the new key, or null if it does not fit this game. */
const LEGACY: Record<string, { key: string; read(raw: string): string | null }> = {
  [SAVE_KEY]: {
    key: 'decodify.save.v1',
    read(raw) {
      const save: unknown = JSON.parse(raw);
      // The same key once held saves for two unrelated levels, which have no place here.
      const ours =
        isObject(save) &&
        save.version === 1 &&
        Array.isArray(save.unlocked) &&
        save.unlocked.some((id) => typeof id === 'string' && /^ch\d\d$/.test(id));
      return ours ? raw : null;
    },
  },
  [SETTINGS_KEY]: {
    key: 'decodify.muted.v1',
    read: (raw) => (raw === '1' ? JSON.stringify({ music: 0, sfx: 0 }) : null),
  },
  [TUNING_KEY]: {
    key: 'decodify.tuning.v1',
    read: (raw) => (isObject(JSON.parse(raw)) ? raw : null),
  },
};

/**
 * Call before reading `key`. Data already under the new key always wins, and an
 * old entry is removed only once its copy is confirmed; anything that does not
 * fit is left where it was.
 */
export function adoptLegacy(storage: Store, key: string): void {
  const legacy = LEGACY[key];
  if (!legacy) return;
  try {
    if (storage.getItem(key) !== null) return;
    const old = storage.getItem(legacy.key);
    if (old === null) return;
    const value = legacy.read(old);
    if (value === null) return;
    storage.setItem(key, value);
    if (storage.getItem(key) === value) storage.removeItem(legacy.key);
  } catch {
    // Unreadable or blocked storage: leave everything as it is.
  }
}
