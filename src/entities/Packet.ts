import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { burst, fitBody, SCALE } from '@/core/sprite';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** An enemy round. Hurts on contact; a lunge or a quill knocks it out of the air. */
export class Packet extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  constructor(scene: GameScene, x: number, y: number, vx: number, vy = 0, tint?: number) {
    super(scene, x, y, TEX.packet);
    scene.add.existing(this).setScale(SCALE * 1.25);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.enemies + 1).setRotation(Math.atan2(vy, vx));
    if (tint !== undefined) this.setTint(tint);
    scene.groups.projectiles.add(this);
    this.body.setAllowGravity(false);
    fitBody(this.body, 8, 8, 6, 2);
    this.body.setVelocity(vx, vy);
    scene.time.delayedCall(4200, () => this.active && this.destroy());
  }

  pop(tint = 0xff6b4f): void {
    if (!this.active) return;
    burst(this.scene, this.x, this.y, tint, 7, { speed: 130, life: 260, gravity: 0 });
    this.destroy();
  }
}
