import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { SCALE } from '@/core/sprite';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** Railing spikes. Touching them costs a life. */
export class Spikes extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.spike);
    scene.add.existing(this).setScale(SCALE);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.hazards);
    // Only the lower half hurts; standing beside them is safe.
    this.body.setSize(22, 12);
    this.body.setOffset(5, 20);
    scene.groups.hazards.add(this);
  }
}
