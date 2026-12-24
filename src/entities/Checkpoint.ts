import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { sfx } from '@/core/audio';
import { SCALE } from '@/core/sprite';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** A street lamp. Lighting it saves the run, restores health and sets the respawn. */
export class Checkpoint extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.StaticBody;
  activated = false;
  /** World y of the floor it stands on. */
  readonly floorY: number;
  private halo: Phaser.GameObjects.Image;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y + (scene.level?.tileSize ?? GAME.TILE_SIZE) / 2, TEX.checkpoint, 0);
    this.floorY = this.y;
    this.setOrigin(0.5, 1).setScale(SCALE).setDepth(DEPTH.items);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body.setSize(34, 96);
    this.body.setOffset(1, -24);
    scene.groups.checkpoints.add(this);
    this.halo = scene.add
      .image(x, this.y - 57, TEX.glow)
      .setTint(0xe8b23a)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.items)
      .setAlpha(0);
  }

  activate(silent = false): boolean {
    if (this.activated) return false;
    this.activated = true;
    this.setFrame(1);
    this.scene.tweens.add({ targets: this.halo, alpha: 0.42, duration: silent ? 0 : 500 });
    if (!silent) sfx.play('checkpoint');
    return true;
  }
}
