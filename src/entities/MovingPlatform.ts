import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { fitBody, SCALE } from '@/core/sprite';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export interface MovingPlatformOptions {
  /** Travel in tiles. */
  dx?: number;
  dy?: number;
  /** Average travel speed, px/s. */
  speed?: number;
}

/**
 * A platform that glides back and forth with a tween. The body is kinematic;
 * `GameScene.carryRiders()` moves the player by its per-frame motion.
 */
export class MovingPlatform extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  constructor(scene: GameScene, x: number, y: number, options: MovingPlatformOptions = {}) {
    super(scene, x, y, TEX.platform);
    scene.add.existing(this).setScale(SCALE);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.platforms);

    // Join the group *before* configuring the body: a Physics Group applies its
    // own defaults (immovable: false) when a body is added.
    scene.groups.platforms.add(this);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    fitBody(this.body, 96, 18, 0, 1);

    const tile = scene.level?.tileSize ?? GAME.TILE_SIZE;
    const dx = (options.dx ?? 0) * tile;
    const dy = (options.dy ?? 0) * tile;
    const distance = Math.hypot(dx, dy);
    if (distance < 1) return;
    scene.tweens.add({
      targets: this,
      x: x + dx,
      y: y + dy,
      duration: (distance / Math.max(10, options.speed ?? 80)) * 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}
