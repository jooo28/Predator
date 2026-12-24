import { describe, expect, it } from 'vitest';
import { GameState } from '@/systems/GameState';
import { SaveManager, type StorageLike } from '@/systems/SaveManager';

function memoryStorage(): StorageLike & { dump: () => Map<string, string> } {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
    dump: () => data,
  };
}

describe('SaveManager', () => {
  it('starts with only the first level unlocked', () => {
    const save = new SaveManager(memoryStorage());
    expect(save.isUnlocked('ch01')).toBe(true);
    expect(save.isUnlocked('ch02')).toBe(false);
  });

  it('persists unlocks across instances', () => {
    const storage = memoryStorage();
    const first = new SaveManager(storage);
    first.unlock('ch02');

    const second = new SaveManager(storage);
    expect(second.isUnlocked('ch02')).toBe(true);
  });

  it('keeps the best values, never the worst', () => {
    const save = new SaveManager(memoryStorage());
    save.recordBest('ch01', { coins: 10, score: 500 });
    save.recordBest('ch01', { coins: 4, score: 900 });

    expect(save.bestFor('ch01')).toEqual({ coins: 10, score: 900 });
  });

  it('resets to defaults', () => {
    const save = new SaveManager(memoryStorage());
    save.unlock('ch02');
    save.recordBest('ch01', { coins: 5, score: 50 });
    save.reset();

    expect(save.isUnlocked('ch02')).toBe(false);
    expect(save.bestFor('ch01')).toBeUndefined();
  });

  it('survives corrupt JSON', () => {
    const storage = memoryStorage();
    storage.setItem('predator.save.v1', '{not json');
    const save = new SaveManager(storage);
    expect(save.isUnlocked('ch01')).toBe(true);
  });

  it('discards saves from an unknown version', () => {
    const storage = memoryStorage();
    storage.setItem('predator.save.v1', JSON.stringify({ version: 99, unlocked: ['ch09'] }));
    const save = new SaveManager(storage);
    expect(save.isUnlocked('ch09')).toBe(false);
  });

  it('works with no storage at all (SSR / tests)', () => {
    const save = new SaveManager(null);
    expect(save.isUnlocked('ch01')).toBe(true);
    save.unlock('ch02');
    expect(save.isUnlocked('ch02')).toBe(true);
  });

  it('unlockAll unlocks every provided level id and persists', () => {
    const storage = memoryStorage();
    const first = new SaveManager(storage);
    first.unlockAll(['ch01', 'ch02', 'ch03']);

    const second = new SaveManager(storage);
    expect(second.isUnlocked('ch01')).toBe(true);
    expect(second.isUnlocked('ch02')).toBe(true);
    expect(second.isUnlocked('ch03')).toBe(true);
  });

  it('keeps what is good in a half-damaged save', () => {
    const storage = memoryStorage();
    storage.setItem(
      'predator.save.v1',
      JSON.stringify({
        version: 1,
        started: true,
        current: 'ch07',
        run: { levelId: 'ch02', score: 'lots' },
        unlocked: ['ch01', 4, null, 'ch02'],
        best: { ch01: { coins: 'x', score: 420, rank: 'Z' }, ch02: 7 },
      }),
    );
    const save = new SaveManager(storage);
    const data = save.snapshot;
    expect(data.unlocked).toEqual(['ch01', 'ch02']);
    // Chapter 7 is locked, so Continue falls back to the furthest open one.
    expect(data.current).toBe('ch02');
    expect(data.run).toBeNull();
    expect(save.bestFor('ch01')).toEqual({ coins: 0, score: 420 });
    expect(save.bestFor('ch02')).toBeUndefined();
  });

  it('remembers a run in progress, and a new game forgets it', () => {
    const storage = memoryStorage();
    const first = new SaveManager(storage);
    expect(first.hasProgress).toBe(false);
    first.newGame();
    first.unlock('ch02');
    const state = new GameState();
    state.startRun('ch02');
    state.addCoin();
    state.reachCheckpoint('ch02', 400, 300);
    first.setCurrent('ch02', state.serialize());

    const second = new SaveManager(storage);
    expect(second.hasProgress).toBe(true);
    expect(second.snapshot.current).toBe('ch02');
    expect(second.snapshot.run).toMatchObject({
      levelId: 'ch02',
      checkpoint: { x: 400, y: 300, snapshot: { coins: 1 } },
    });

    second.newGame();
    expect(second.snapshot).toMatchObject({
      started: true,
      current: 'ch01',
      run: null,
      unlocked: ['ch01'],
      best: {},
    });
  });

  it('keeps fastest time, highest fragments, and highest rank', () => {
    const save = new SaveManager(memoryStorage());
    save.recordBest('ch01', { coins: 8, score: 400, fragments: 2, timeMs: 32_000, rank: 'A' });
    save.recordBest('ch01', { coins: 5, score: 350, fragments: 3, timeMs: 24_000, rank: 'S' });
    save.recordBest('ch01', { coins: 9, score: 300, fragments: 1, timeMs: 40_000, rank: 'B' });

    expect(save.bestFor('ch01')).toEqual({
      coins: 9,
      score: 400,
      fragments: 3,
      timeMs: 24_000,
      rank: 'S',
    });
  });
});
