import { sfx } from '@/core/audio';
import { fitBody } from '@/core/sprite';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import { Packet } from '@/entities/Packet';
import type { GameScene } from '@/scenes/GameScene';

/** A fixed gun. It brightens for a third of a second before every shot. */
export class Turret extends Enemy {
  private dir = -1;
  private nextShotAt = 0;
  private telegraphing = false;

  constructor(scene: GameScene, x: number, y: number, spawnIndex?: number) {
    super(scene, x, y - 4, TEX.sentry, 0);
    this.spawnIndex = spawnIndex;
    this.points = 200;
    scene.groups.enemies.add(this);
    fitBody(this.body, 28, 30, 6, 10);
    this.body.setImmovable(true);
    this.body.pushable = false;
    // An immovable body is never separated from static tiles, so gravity would
    // drop it through the floor.
    this.body.setAllowGravity(false);
  }

  protected tick(time: number, _delta: number): void {
    const scene = this.scene as GameScene;
    const player = scene.player;
    if (!player || player.dead) return;
    const dx = player.x - this.x;
    this.dir = dx < 0 ? -1 : 1;
    this.setFlipX(this.dir > 0);
    if (Math.abs(dx) > 420 || Math.abs(player.y - this.y) > 130) return;
    if (this.telegraphing || time < this.nextShotAt) return;

    this.telegraphing = true;
    this.nextShotAt = time + 2300;
    this.setTint(0xffc9a0);
    scene.time.delayedCall(380, () => {
      this.telegraphing = false;
      if (!this.alive || !this.active) return;
      this.clearTint();
      new Packet(scene, this.x + this.dir * 20, this.y - 2, this.dir * 230);
      sfx.play('shoot');
    });
  }
}
