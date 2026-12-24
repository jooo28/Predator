import type Phaser from 'phaser';
import { TEX } from '@/core/textures';
import type { PlayerSpec } from '@/content/player';

/** Animations are built from the player spec, so a new hero sheet is a data change. */
export function registerAnimations(scene: Phaser.Scene, spec: PlayerSpec): void {
  for (const [name, frames] of Object.entries(spec.anims)) {
    const rate = name === 'run' ? spec.runFrameRate : 4;
    create(scene, `player-${name}`, spec.texture, frames, rate);
  }
  create(scene, 'walker-walk', TEX.walker, [0, 1, 2, 3], 7);
  create(scene, 'guard-walk', TEX.guard, [0, 1, 2, 3], 5);
  create(scene, 'bug-fly', TEX.bug, [0, 1], 18);
}

function create(
  scene: Phaser.Scene,
  key: string,
  texture: string,
  frames: number[],
  frameRate: number,
): void {
  if (scene.anims.exists(key)) return;
  scene.anims.create({
    key,
    frames: frames.map((frame) => ({ key: texture, frame })),
    frameRate,
    repeat: frames.length > 1 ? -1 : 0,
  });
}
