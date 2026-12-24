import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { sfx } from '@/core/audio';
import { fitBody, SCALE } from '@/core/sprite';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Evidence. Barely a shimmer to the eye; echo sense brings it into focus, and
 * only then can it be picked up. Three per chapter, all needed for an S rank.
 */
export class Clue extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;
  collected = false;

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    readonly order: number,
    readonly spawnIndex?: number,
  ) {
    super(scene, x, y, TEX.fragment);
    scene.add.existing(this).setScale(SCALE).setAlpha(0.2);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.items).setBlendMode(Phaser.BlendModes.ADD);
    scene.groups.fragments.add(this);
    this.body.setAllowGravity(false);
    fitBody(this.body, 44, 52, -4, -8);
    scene.tweens.add({ targets: this, angle: 360, duration: 9000, repeat: -1 });
    scene.onSense(this, (on) => {
      if (this.collected) return;
      scene.tweens.add({
        targets: this,
        alpha: on ? 1 : 0.2,
        scale: on ? 0.72 : SCALE,
        duration: 220,
      });
    });
  }

  collect(): boolean {
    if (this.collected) return false;
    this.collected = true;
    this.body.enable = false;
    sfx.play('evidence');
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scale: 1.6,
      duration: 420,
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
