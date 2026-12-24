import { SAVE_KEY } from '@/config/game';
import { adoptLegacy } from '@/systems/legacyStorage';
import { bestRank } from '@/utils/rank';
import type { ProgressSnapshot, SavedRun } from '@/systems/GameState';
import type { Rank } from '@/types';

/** Minimal storage interface so the save system is testable in Node. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface BestEntry {
  coins: number;
  score: number;
  /** Most evidence found in one clear. */
  fragments?: number;
  /** Fastest clear, ms. */
  timeMs?: number;
  /** Best rank achieved. */
  rank?: Rank;
}

export interface SaveData {
  version: 1;
  /** False until New Game has been chosen once. */
  started: boolean;
  /** Chapter that Continue Game returns to. */
  current: string;
  /** Mid-chapter progress, when there is any. */
  run: SavedRun | null;
  /** True once the ending has been seen. */
  finished: boolean;
  /** Level ids the player may enter. */
  unlocked: string[];
  /** Personal bests per level id. */
  best: Record<string, BestEntry>;
}

const DEFAULT_UNLOCKED = ['ch01'];

function defaultSave(): SaveData {
  return {
    version: 1,
    started: false,
    current: DEFAULT_UNLOCKED[0],
    run: null,
    finished: false,
    unlocked: [...DEFAULT_UNLOCKED],
    best: {},
  };
}

function detectStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined') return null;
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Progress persistence. Deliberately boring: one JSON blob, one version field.
 * Everything read back is checked field by field, so a damaged or hand-edited
 * save degrades to something playable instead of crashing.
 */
export class SaveManager {
  private data: SaveData;

  constructor(private storage: StorageLike | null = detectStorage()) {
    this.data = this.load();
  }

  private load(): SaveData {
    if (!this.storage) return defaultSave();
    try {
      adoptLegacy(this.storage, SAVE_KEY);
      const raw = this.storage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      return this.sanitize(JSON.parse(raw) as unknown);
    } catch {
      return defaultSave();
    }
  }

  private sanitize(raw: unknown): SaveData {
    if (!isRecord(raw)) return defaultSave();
    if (raw.version !== 1) return defaultSave();

    const unlocked = Array.isArray(raw.unlocked)
      ? raw.unlocked.filter((id): id is string => typeof id === 'string')
      : [];

    const best: Record<string, BestEntry> = {};
    if (isRecord(raw.best)) {
      for (const [id, entry] of Object.entries(raw.best)) {
        if (!isRecord(entry)) continue;
        best[id] = {
          coins: typeof entry.coins === 'number' ? entry.coins : 0,
          score: typeof entry.score === 'number' ? entry.score : 0,
          fragments: typeof entry.fragments === 'number' ? entry.fragments : undefined,
          timeMs: typeof entry.timeMs === 'number' ? entry.timeMs : undefined,
          rank: isRank(entry.rank) ? entry.rank : undefined,
        };
      }
    }

    const open = [...new Set([...DEFAULT_UNLOCKED, ...unlocked])];
    const run = readRun(raw.run);
    return {
      version: 1,
      started: raw.started === true,
      current:
        typeof raw.current === 'string' && open.includes(raw.current)
          ? raw.current
          : open[open.length - 1],
      run: run && open.includes(run.levelId) ? run : null,
      finished: raw.finished === true,
      unlocked: open,
      best,
    };
  }

  private persist(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Private mode / quota — progress simply will not persist.
    }
  }

  get snapshot(): SaveData {
    return {
      ...this.data,
      unlocked: [...this.data.unlocked],
      best: { ...this.data.best },
    };
  }

  get hasProgress(): boolean {
    return this.data.started;
  }

  /** Wipe progress and mark a fresh game as begun. */
  newGame(): void {
    this.data = { ...defaultSave(), started: true };
    this.persist();
  }

  /** Remember where Continue Game should return to. */
  setCurrent(levelId: string, run: SavedRun | null = null): void {
    this.data.started = true;
    this.data.current = levelId;
    this.data.run = run;
    this.persist();
  }

  finish(): void {
    this.data.finished = true;
    this.persist();
  }

  isUnlocked(levelId: string): boolean {
    return this.data.unlocked.includes(levelId);
  }

  unlock(levelId: string): void {
    if (this.isUnlocked(levelId)) return;
    this.data.unlocked.push(levelId);
    this.persist();
  }

  /** Unlock every provided level id (used by the chapter map's `U` shortcut). */
  unlockAll(levelIds: string[]): void {
    let changed = false;
    for (const id of levelIds) {
      if (!this.isUnlocked(id)) {
        this.data.unlocked.push(id);
        changed = true;
      }
    }
    if (changed) this.persist();
  }

  bestFor(levelId: string): BestEntry | undefined {
    return this.data.best[levelId];
  }

  recordBest(levelId: string, entry: BestEntry): void {
    const previous = this.data.best[levelId];
    const times = [previous?.timeMs, entry.timeMs].filter(
      (value): value is number => typeof value === 'number',
    );
    const next: BestEntry = {
      coins: Math.max(previous?.coins ?? 0, entry.coins),
      score: Math.max(previous?.score ?? 0, entry.score),
    };
    if (previous?.fragments !== undefined || entry.fragments !== undefined) {
      next.fragments = Math.max(previous?.fragments ?? 0, entry.fragments ?? 0);
    }
    if (times.length > 0) {
      next.timeMs = Math.min(...times);
    }
    const rank = bestRank(previous?.rank, entry.rank);
    if (rank !== undefined) {
      next.rank = rank;
    }
    this.data.best[levelId] = next;
    this.persist();
  }

  reset(): void {
    this.data = defaultSave();
    this.persist();
  }
}

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];

function readSnapshot(raw: unknown): ProgressSnapshot | null {
  if (!isRecord(raw)) return null;
  const { coins, score, levelCoins, fragments } = raw;
  if (!isNumber(coins) || !isNumber(score) || !isNumber(levelCoins) || !isNumber(fragments))
    return null;
  return { coins, score, levelCoins, fragments };
}

function readRun(raw: unknown): SavedRun | null {
  if (!isRecord(raw) || typeof raw.levelId !== 'string') return null;
  if (
    !isNumber(raw.score) ||
    !isNumber(raw.coins) ||
    !isNumber(raw.timeMs) ||
    !isNumber(raw.deaths)
  )
    return null;
  let checkpoint: SavedRun['checkpoint'] = null;
  if (raw.checkpoint !== null) {
    if (!isRecord(raw.checkpoint) || raw.checkpoint.levelId !== raw.levelId) return null;
    const { x, y } = raw.checkpoint;
    const snapshot = readSnapshot(raw.checkpoint.snapshot);
    if (!isNumber(x) || !isNumber(y) || !snapshot) return null;
    checkpoint = { levelId: raw.levelId, x, y, snapshot };
  }
  return {
    levelId: raw.levelId,
    score: raw.score,
    coins: raw.coins,
    timeMs: raw.timeMs,
    deaths: raw.deaths,
    checkpoint,
    banked: Array.isArray(raw.banked) ? raw.banked.filter(isNumber) : [],
    signals: strings(raw.signals),
    seen: strings(raw.seen),
  };
}

function isRank(value: unknown): value is Rank {
  return value === 'S' || value === 'A' || value === 'B' || value === 'C';
}

export const save = new SaveManager();
