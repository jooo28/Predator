import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { SCALE } from '@/core/sprite';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** A steam vent. Touching it while not already rising throws the player up. */
export class Spring extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;
  private coolingDown = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.spring);
    scene.add.existing(this).setScale(SCALE);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.hazards);
    this.body.setSize(28, 18);
    this.body.setOffset(2, 12);
    scene.groups.springs.add(this);
  }

  canTrigger(): boolean {
    return !this.coolingDown;
  }

  trigger(): void {
    this.coolingDown = true;
    this.scene.tweens.add({
      targets: this,
      alpha: 0.5,
      duration: 110,
      yoyo: true,
      onComplete: () => (this.coolingDown = false),
    });
  }
}
