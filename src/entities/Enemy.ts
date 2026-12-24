import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { SCALE } from '@/core/sprite';

export type HitKind = 'stomp' | 'dash' | 'quill';
/** What a blow did: defeated it, wounded it, or glanced off. */
export type HitResult = 'kill' | 'hit' | 'block';

/** Base class for anything the player can fight. */
export abstract class Enemy extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  alive = true;
  points = 100;
  /** Patrol speed, px/s. */
  speed = 60;
  spawnIndex?: number;
  /** When every enemy sharing a squad is down, `clear:<squad>` fires. */
  squad?: string;
  /** Harmless to touch (a dazed boss, a hologram). */
  harmless = false;
  /** Quills will not seek it out: the player cannot yet tell it is real. */
  disguised = false;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string, frame = 0) {
    super(scene, x, y, texture, frame);
    scene.add.existing(this).setScale(SCALE);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.enemies);
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (this.alive) this.tick(time, delta);
  }

  protected abstract tick(time: number, delta: number): void;

  /** Override for armour, hit points or phases. */
  takeHit(_kind: HitKind, _time: number): HitResult {
    return 'kill';
  }

  kill(): void {
    if (!this.alive) return;
    this.alive = false;
    this.body.enable = false;
    this.anims.stop();
    this.scene.tweens.add({
      targets: this,
      angle: this.flipX ? -80 : 80,
      alpha: 0,
      y: this.y + 14,
      duration: 340,
      ease: 'Quad.easeIn',
      onComplete: () => this.destroy(),
    });
  }
}
