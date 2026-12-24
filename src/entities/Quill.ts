import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { fitBody, SCALE } from '@/core/sprite';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** The Predator's thrown blade. Trips switches, breaks lamps, drops drones. */
export class Quill extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  constructor(scene: GameScene, x: number, y: number, angle: number) {
    super(scene, x, y, TEX.quill);
    scene.add
      .existing(this)
      .setScale(SCALE * 1.3)
      .setRotation(angle);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.player + 1);
    scene.groups.quills.add(this);
    this.body.setAllowGravity(false);
    fitBody(this.body, 14, 14, 6, -2);
    const speed = 760;
    this.body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    scene.time.delayedCall(620, () => this.active && this.destroy());
  }
}
