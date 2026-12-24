import type Phaser from 'phaser';
import { SCENES } from '@/config/game';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';

/** Where the story goes next. Every menu that starts play goes through here. */

export type StoryKind = 'prologue' | 'intro' | 'outro' | 'ending';
export interface StoryData {
  kind: StoryKind;
  levelId?: string;
}

export function tellStory(scene: Phaser.Scene, kind: StoryKind, levelId?: string): void {
  scene.scene.start(SCENES.STORY, { kind, levelId } satisfies StoryData);
}

export function startNewGame(scene: Phaser.Scene): void {
  save.newGame();
  gameState.reset();
  tellStory(scene, 'prologue');
}

/** Resume from the last lamp when there is one, else open the chapter afresh. */
export function continueGame(scene: Phaser.Scene): void {
  const { current, run } = save.snapshot;
  if (run && run.levelId === current && getLevel(current)) {
    gameState.restore(run);
    scene.scene.start(SCENES.GAME, { levelId: current });
    return;
  }
  playChapter(scene, current);
}

export function playChapter(scene: Phaser.Scene, levelId: string): void {
  gameState.startRun(levelId);
  tellStory(scene, 'intro', levelId);
}
