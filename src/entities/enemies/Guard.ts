import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import { Walker } from '@/entities/enemies/Walker';
import type { GameScene } from '@/scenes/GameScene';

const SIGHT = 190;

/**
 * A patrolling guard with a lantern. Standing in the light fills the exposure
 * meter; in shade, behind a wall or behind the guard's back you are invisible.
 */
export class Guard extends Walker {
  private cone: Phaser.GameObjects.Graphics;
  private pauseUntil = 0;
  private lastDir = 0;

  constructor(scene: GameScene, x: number, y: number, spawnIndex?: number, range = 4) {
    super(scene, x, y, spawnIndex, range, TEX.guard, 'guard-walk');
    this.points = 200;
    this.speed = 48;
    this.cone = scene.add
      .graphics()
      .setDepth(DEPTH.enemies - 1)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.once('destroy', () => this.cone.destroy());
  }

  protected override tick(time: number, delta: number): void {
    super.tick(time, delta);
    // Guards stop and look at each end of the beat: that is the window to move.
    if (this.lastDir !== 0 && this.dir !== this.lastDir) this.pauseUntil = time + 700;
    this.lastDir = this.dir;
    if (time < this.pauseUntil) {
      this.setVelocityX(0);
      this.anims.pause();
    } else if (this.anims.isPaused) this.anims.resume();

    const scene = this.scene as GameScene;
    const ex = this.x + this.dir * 8;
    const ey = this.y - 4;
    const sees = scene.canBeSeen(
      ex,
      ey,
      (dx, dy) =>
        dx * this.dir > 0 && dx * this.dir < SIGHT && Math.abs(dy) < 14 + Math.abs(dx) * 0.3,
    );
    if (sees) scene.expose(delta, 1.9);

    let reach = SIGHT;
    for (let d = 16; d < SIGHT; d += 16) {
      if (scene.level.isSolidAt(ex + this.dir * d, ey + 6)) {
        reach = d;
        break;
      }
    }
    this.cone.clear();
    for (const [k, a] of [
      [1, 0.09],
      [0.7, 0.09],
      [0.4, 0.1],
    ]) {
      const r = reach * k;
      this.cone.fillStyle(sees ? 0xff5a3c : 0xf3d58a, a);
      this.cone.fillTriangle(
        ex,
        ey,
        ex + this.dir * r,
        ey - 14 - r * 0.3,
        ex + this.dir * r,
        ey + 14 + r * 0.3,
      );
    }
  }

  override kill(): void {
    this.cone.clear();
    super.kill();
  }
}
