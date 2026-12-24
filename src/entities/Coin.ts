import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import { fitBody, SCALE } from '@/core/sprite';
import type { GameScene } from '@/scenes/GameScene';

/** An echo: a mote of remembered sound. Worth points, and refills echo sense. */
export class Coin extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;
  collected = false;

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    readonly spawnIndex?: number,
  ) {
    super(scene, x, y, TEX.coin);
    scene.add.existing(this).setScale(SCALE);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.items).setBlendMode(Phaser.BlendModes.ADD);
    scene.groups.coins.add(this);
    this.body.setAllowGravity(false);
    fitBody(this.body, 26, 26, -1, -1);
    scene.tweens.add({
      targets: this,
      y: y - 4,
      duration: 900,
      delay: (x * 7) % 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  collect(): boolean {
    if (this.collected) return false;
    this.collected = true;
    this.body.enable = false;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      y: this.y - 18,
      alpha: 0,
      scale: 1.1,
      duration: 240,
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
