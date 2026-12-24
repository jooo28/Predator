import { GAME } from '@/config/game';
import { fitBody } from '@/core/sprite';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

/** A Choir listening drone, patrolling along a sine wave. */
export class Drone extends Enemy {
  private dir = -1;
  private readonly spawnX: number;
  private readonly spawnY: number;
  private readonly rangePx: number;
  private readonly phase: number;

  constructor(scene: GameScene, x: number, y: number, rangeTiles = 3.5, spawnIndex?: number) {
    super(scene, x, y, TEX.bug, 0);
    this.spawnIndex = spawnIndex;
    this.spawnX = x;
    this.spawnY = y;
    this.rangePx = Math.max(1.5, rangeTiles) * (scene.level?.tileSize ?? GAME.TILE_SIZE);
    this.phase = (x * 0.05) % (Math.PI * 2);
    this.points = 150;
    this.speed = 78;
    scene.groups.enemies.add(this);
    this.body.setAllowGravity(false);
    fitBody(this.body, 26, 18, 9, 7);
    this.play('bug-fly');
  }

  protected tick(time: number, _delta: number): void {
    if (this.body.blocked.left || this.x <= this.spawnX - this.rangePx) this.dir = 1;
    if (this.body.blocked.right || this.x >= this.spawnX + this.rangePx) this.dir = -1;
    this.setVelocityX(this.dir * this.speed);
    this.setFlipX(this.dir > 0);
    const targetY = this.spawnY + Math.sin(time * 0.0045 + this.phase) * 20;
    this.setVelocityY((targetY - this.y) * 5);
  }
}
