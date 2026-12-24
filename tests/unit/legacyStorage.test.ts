import { describe, expect, it } from 'vitest';
import { SAVE_KEY, SETTINGS_KEY, TUNING_KEY } from '@/config/game';
import { adoptLegacy } from '@/systems/legacyStorage';
import { SaveManager } from '@/systems/SaveManager';

const OLD_SAVE = 'decodify.save.v1';
const OLD_MUTE = 'decodify.muted.v1';
const OLD_TUNING = 'decodify.tuning.v1';

function store(entries: Record<string, string>) {
  const data = new Map(Object.entries(entries));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}
const progress = (current: string) =>
  JSON.stringify({ version: 1, started: true, current, unlocked: ['ch01', 'ch02', 'ch03'] });

describe('data under the old key names', () => {
  it('moves saved progress, and the game continues from it', () => {
    const s = store({ [OLD_SAVE]: progress('ch03') });
    const save = new SaveManager(s);
    expect(save.snapshot).toMatchObject({ started: true, current: 'ch03' });
    expect(save.isUnlocked('ch03')).toBe(true);
    expect(s.data.has(OLD_SAVE)).toBe(false);
    expect(s.data.get(SAVE_KEY)).toBe(progress('ch03'));
  });

  it('never replaces newer progress, and leaves the old copy alone', () => {
    const s = store({ [SAVE_KEY]: progress('ch02'), [OLD_SAVE]: progress('ch03') });
    expect(new SaveManager(s).snapshot.current).toBe('ch02');
    expect(s.data.get(OLD_SAVE)).toBe(progress('ch03'));
  });

  it('leaves a save from other levels, or a broken one, untouched', () => {
    for (const old of [JSON.stringify({ version: 2, unlocked: ['1-1', '1-2'] }), '{broken']) {
      const s = store({ [OLD_SAVE]: old });
      expect(new SaveManager(s).snapshot.current).toBe('ch01');
      expect(s.data.get(OLD_SAVE)).toBe(old);
      expect(s.data.has(SAVE_KEY)).toBe(false);
    }
  });

  it('moves the mute choice and the tuning panel values', () => {
    const s = store({ [OLD_MUTE]: '1', [OLD_TUNING]: '{"gravity":1700}' });
    adoptLegacy(s, SETTINGS_KEY);
    adoptLegacy(s, TUNING_KEY);
    expect(JSON.parse(s.data.get(SETTINGS_KEY)!)).toEqual({ music: 0, sfx: 0 });
    expect(s.data.get(TUNING_KEY)).toBe('{"gravity":1700}');
    expect([...s.data.keys()].sort()).toEqual([SETTINGS_KEY, TUNING_KEY].sort());
  });

  it('keeps the old copy when the new one cannot be written', () => {
    const s = store({ [OLD_SAVE]: progress('ch03') });
    s.setItem = () => {
      throw new Error('quota');
    };
    adoptLegacy(s, SAVE_KEY);
    expect(s.data.get(OLD_SAVE)).toBe(progress('ch03'));
  });
});
