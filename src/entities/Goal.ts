import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { SCALE } from '@/core/sprite';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** The way out of the chapter. `needs` lists signals that must fire first. */
export class Goal extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    readonly needs: string[] = [],
    readonly locked = '',
  ) {
    super(scene, x, y + (scene.level?.tileSize ?? GAME.TILE_SIZE) / 2, TEX.goal);
    this.setOrigin(0.5, 1).setScale(SCALE).setDepth(DEPTH.items);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(30, 80);
    const halo = scene.add
      .image(x, this.y - 74, TEX.glow)
      .setTint(0xe8b23a)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.items)
      .setAlpha(0.5);
    scene.tweens.add({
      targets: halo,
      alpha: 0.3,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}
