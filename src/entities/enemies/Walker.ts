import { GAME } from '@/config/game';
import { fitBody } from '@/core/sprite';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Ground patrol: turns at walls and ledges. Optional `range` (tiles) keeps it
 * near its post. Used directly for hired thugs, and extended by `Guard`.
 */
export class Walker extends Enemy {
  dir = -1;
  private readonly spawnX: number;
  private readonly rangePx?: number;

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    spawnIndex?: number,
    rangeTiles?: number,
    texture: string = TEX.walker,
    anim = 'walker-walk',
  ) {
    super(scene, x, y - 15, texture, 0);
    this.spawnIndex = spawnIndex;
    this.spawnX = x;
    if (rangeTiles !== undefined && Number.isFinite(rangeTiles) && rangeTiles > 0) {
      this.rangePx = rangeTiles * (scene.level?.tileSize ?? GAME.TILE_SIZE);
    }
    this.speed = 58;
    this.play(anim);
    scene.groups.enemies.add(this);
    fitBody(this.body, 20, 46, 20, 17);
  }

  protected tick(_time: number, _delta: number): void {
    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;
    if (this.rangePx !== undefined) {
      if (this.x <= this.spawnX - this.rangePx) this.dir = 1;
      if (this.x >= this.spawnX + this.rangePx) this.dir = -1;
    }
    const level = (this.scene as GameScene).level;
    if (level && this.body.blocked.down) {
      const aheadX = this.x + this.dir * (this.body.halfWidth + 4);
      if (!level.isGroundAt(aheadX, this.body.bottom + 4)) this.dir *= -1;
    }
    this.setVelocityX(this.dir * this.speed);
    this.setFlipX(this.dir < 0);
  }
}
