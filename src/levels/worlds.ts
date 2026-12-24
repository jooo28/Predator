import { ch01, ch02, ch03, ch04, ch05 } from './chapters/act1';
import { ch06, ch07, ch08, ch09, ch10 } from './chapters/act2';
import type { LevelDef } from '@/types';

/** The campaign, in order. Map, unlocking, ranking and saves all follow it. */
export const CAMPAIGN: LevelDef[] = [ch01, ch02, ch03, ch04, ch05, ch06, ch07, ch08, ch09, ch10];

/** Levels built at runtime (Night Patrol). */
const runtimeLevels = new Map<string, LevelDef>();

export function registerLevel(level: LevelDef): void {
  runtimeLevels.set(level.id, level);
}

export function allLevels(): LevelDef[] {
  return [...CAMPAIGN, ...runtimeLevels.values()];
}

export function getLevel(id: string): LevelDef | undefined {
  return allLevels().find((level) => level.id === id);
}

export function nextLevel(id: string): LevelDef | undefined {
  const index = CAMPAIGN.findIndex((level) => level.id === id);
  return index >= 0 ? CAMPAIGN[index + 1] : undefined;
}

/** 1-based chapter number; 0 for a Night Patrol. */
export function chapterOf(id: string): number {
  return CAMPAIGN.findIndex((level) => level.id === id) + 1;
}
