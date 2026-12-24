import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { sfx } from '@/core/audio';
import { burst, SCALE } from '@/core/sprite';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** Boarded-up planks: solid to a walk, splinters to a lunge. */
export class BreakableBlock extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;
  private broken = false;

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    readonly tileX: number,
    readonly tileY: number,
  ) {
    super(scene, x, y, TEX.breakable);
    scene.add.existing(this).setScale(SCALE);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.tiles + 1);
    scene.groups.breakables.add(this);
  }

  shatter(): boolean {
    if (this.broken) return false;
    this.broken = true;
    this.body.enable = false;
    (this.scene as GameScene).level?.clearTileAt(this.tileX, this.tileY);
    sfx.play('shatter');
    burst(this.scene, this.x, this.y, 0x9a7a58, 16, {
      speed: 240,
      gravity: 700,
      life: 520,
      size: 1.4,
    });
    this.destroy();
    return true;
  }
}
