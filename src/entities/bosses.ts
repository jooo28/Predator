import Phaser from 'phaser';
import { sfx } from '@/core/audio';
import { bus } from '@/core/EventBus';
import { burst, fitBody, SCALE } from '@/core/sprite';
import { TEX } from '@/core/textures';
import { Enemy, type HitKind, type HitResult } from '@/entities/Enemy';
import { Packet } from '@/entities/Packet';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';

export interface BossOptions {
  spawnIndex?: number;
  /** Arena edges, world units. */
  left: number;
  right: number;
  floor: number;
}

/** Shared boss behaviour: waking up, hit points, the HUD bar and dying. */
export abstract class Boss extends Enemy {
  protected awake = false;
  protected nextAt = 0;
  private safeUntil = 0;

  constructor(
    protected world: GameScene,
    x: number,
    y: number,
    texture: string,
    readonly title: string,
    public hp: number,
    protected arena: BossOptions,
  ) {
    super(world, x, y, texture, 0);
    this.maxHp = hp;
    this.points = 1500;
    this.spawnIndex = arena.spawnIndex;
    world.groups.enemies.add(this);
  }

  readonly maxHp: number;

  protected get player(): GameScene['player'] {
    return this.world.player;
  }

  protected face(): number {
    const dir = this.player.x < this.x ? -1 : 1;
    this.setFlipX(dir < 0);
    return dir;
  }

  protected override tick(time: number, delta: number): void {
    if (!this.player || this.player.dead) return;
    if (!this.awake) {
      const inside = this.player.x > this.arena.left + 40 && this.player.x < this.arena.right;
      if (!inside || Math.abs(this.player.y - this.y) > 320) return;
      this.awake = true;
      this.nextAt = time + 1300;
      this.world.beginBoss(this);
      bus.emit('boss:changed', { name: this.title, hp: this.hp, max: this.maxHp });
    }
    this.fight(time, delta);
  }

  protected abstract fight(time: number, delta: number): void;
  /** Can this blow hurt right now? */
  protected abstract open(kind: HitKind): boolean;
  protected wounded(_time: number): void {}

  override takeHit(kind: HitKind, time: number): HitResult {
    if (time < this.safeUntil) return 'block';
    if (!this.awake || !this.open(kind)) {
      this.safeUntil = time + 160;
      return 'block';
    }
    this.hp -= 1;
    this.safeUntil = time + 420;
    bus.emit('boss:changed', { name: this.title, hp: this.hp, max: this.maxHp });
    if (this.hp <= 0) return 'kill';
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(90, () => this.active && this.clearTint());
    this.wounded(time);
    return 'hit';
  }

  override kill(): void {
    if (!this.alive) return;
    this.alive = false;
    this.body.enable = false;
    this.setFrame(3);
    bus.emit('boss:changed', null);
    for (let i = 0; i < 6; i++) {
      this.scene.time.delayedCall(i * 170, () => {
        burst(
          this.scene,
          this.x + Phaser.Math.Between(-26, 26),
          this.y + Phaser.Math.Between(-30, 30),
          0xe8b23a,
          14,
          { speed: 260 },
        );
        sfx.play('hit');
      });
    }
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      duration: 700,
      delay: 700,
      onComplete: () => this.destroy(),
    });
    this.world.endBoss();
  }
}

/**
 * Warden Krail. Armoured everywhere until he charges into a wall and dazes
 * himself. From half health he also throws his hammer's shockwave.
 */
export class Warden extends Boss {
  private mode: 'stalk' | 'wind' | 'charge' | 'daze' = 'stalk';
  private dir = -1;

  constructor(world: GameScene, x: number, y: number, arena: BossOptions) {
    super(world, x, y, TEX.warden, 'Warden Krail', 6, arena);
    this.setPosition(x, arena.floor - 55);
    fitBody(this.body, 44, 80, 36, 28);
  }

  protected fight(time: number): void {
    const { left, right } = this.arena;
    switch (this.mode) {
      case 'stalk':
        this.dir = this.face();
        this.setFrame(0);
        this.setVelocityX(this.dir * 42);
        if (time > this.nextAt) {
          this.mode = 'wind';
          this.nextAt = time + 620;
          this.setFrame(1).setVelocityX(0).setTint(0xffb199);
          sfx.play('alarm');
          if (this.hp <= 3) this.shockwave();
        }
        break;
      case 'wind':
        if (time > this.nextAt) {
          this.clearTint();
          this.mode = 'charge';
          this.dir = this.face();
          this.setFrame(2);
          sfx.play('dash');
        }
        break;
      case 'charge': {
        this.setVelocityX(this.dir * (this.hp <= 3 ? 480 : 400));
        const hitWall = this.dir < 0 ? this.x - 30 <= left : this.x + 30 >= right;
        if (hitWall || this.body.blocked.left || this.body.blocked.right) {
          this.mode = 'daze';
          this.harmless = true;
          this.nextAt = time + 2300;
          this.setVelocityX(0).setFrame(3);
          this.world.jolt(180, 0.01);
          sfx.play('gate');
        }
        break;
      }
      case 'daze':
        this.setVelocityX(0);
        if (time > this.nextAt) {
          this.mode = 'stalk';
          this.harmless = false;
          this.nextAt = time + 900;
        }
        break;
    }
  }

  private shockwave(): void {
    for (const d of [-1, 1])
      new Packet(this.world, this.x + d * 40, this.arena.floor - 14, d * 260);
  }

  protected open(): boolean {
    return this.mode === 'daze';
  }
}

/**
 * Mister Encore. Three figures take the stage; two are recordings. Only echo
 * sense shows which one is breathing.
 */
export class Encore extends Boss {
  private decoys: Phaser.GameObjects.Sprite[] = [];
  private mark = 0;
  private threw = false;
  private exposed = false;

  constructor(world: GameScene, x: number, y: number, arena: BossOptions) {
    super(world, x, y, TEX.encore, 'Mister Encore', 5, arena);
    this.setPosition(x, arena.floor - 38);
    this.body.setAllowGravity(false);
    fitBody(this.body, 26, 60, 29, 18);
    this.decoys = [0, 1].map(() =>
      world.add.sprite(x, this.y, TEX.encore, 0).setScale(SCALE).setDepth(this.depth).setAlpha(0),
    );
    world.onSense(this, (on) => {
      this.exposed = on;
      this.showTruth();
    });
    this.once('destroy', () => this.decoys.forEach((d) => d.destroy()));
  }

  private marks(): number[] {
    const { left, right } = this.arena;
    return [0.16, 0.5, 0.84].map((t) => left + (right - left) * t);
  }

  private showTruth(): void {
    if (!this.alive || !this.awake) return;
    this.disguised = !this.exposed;
    this.setTint(this.exposed ? 0xffe2a0 : 0xffffff);
    this.decoys.forEach((d) =>
      d.setAlpha(this.exposed ? 0.22 : 1).setTint(this.exposed ? 0x9fc4d8 : 0xffffff),
    );
  }

  private shuffle(time: number): void {
    const spots = this.marks();
    this.mark = (this.mark + 1 + Math.floor(Math.random() * 2)) % 3;
    this.setX(spots[this.mark]);
    this.body.reset(this.x, this.y);
    const rest = spots.filter((_, i) => i !== this.mark);
    this.decoys.forEach((d, i) => d.setPosition(rest[i], this.y));
    [this, ...this.decoys].forEach((s) => {
      s.setFrame(0).setFlipX(this.player.x < s.x);
      burst(this.scene, s.x, s.y, 0x9a2f3a, 9, { speed: 150, gravity: 0 });
    });
    this.showTruth();
    sfx.play('transition');
    this.threw = false;
    this.nextAt = time + Math.max(1900, 2300 + this.hp * 260);
  }

  protected fight(time: number): void {
    this.body.setVelocity(0, 0);
    if (time > this.nextAt) this.shuffle(time);
    const left = this.nextAt - time;
    if (!this.threw && this.decoys[0].alpha > 0 && left < 1700) {
      this.threw = true;
      [this, ...this.decoys].forEach((s) => s.setFrame(2));
      // Only the living one can really hurt you.
      const aim = Math.atan2(this.player.y - this.y, this.player.x - this.x);
      const fan = this.hp <= 2 ? [-0.32, 0, 0.32] : [-0.16, 0.16];
      for (const a of fan)
        new Packet(
          this.world,
          this.x,
          this.y - 12,
          Math.cos(aim + a) * 250,
          Math.sin(aim + a) * 250,
          0xffc9a0,
        );
      sfx.play('shoot');
    }
  }

  protected open(): boolean {
    return true;
  }

  protected override wounded(time: number): void {
    this.setFrame(3);
    this.nextAt = Math.min(this.nextAt, time + 420);
  }

  override kill(): void {
    this.decoys.forEach((d) => d.setAlpha(0));
    super.kill();
  }
}

/**
 * The Conductor. Three movements. In each he is shielded by resonators hung
 * around the belfry; break them all and he drops to the stage for a few beats.
 */
export class Conductor extends Boss {
  private shield: Phaser.GameObjects.Image;
  private fallenUntil = 0;
  private readonly hoverY: number;
  private volley = 0;
  private ringing = 0;

  constructor(world: GameScene, x: number, y: number, arena: BossOptions) {
    super(world, x, y, TEX.conductor, 'The Conductor', 9, arena);
    this.hoverY = arena.floor - 190;
    this.setPosition(x, this.hoverY);
    this.body.setAllowGravity(false);
    fitBody(this.body, 30, 68, 31, 18);
    this.shield = world.add
      .image(x, this.y, TEX.ring)
      .setTint(0xe8b23a)
      .setScale(0.52)
      .setDepth(this.depth + 1)
      .setAlpha(0.8);
    this.once('destroy', () => this.shield.destroy());
  }

  private get movement(): number {
    return 3 - Math.ceil(this.hp / 3);
  }

  private get down(): boolean {
    return this.scene.time.now < this.fallenUntil;
  }

  protected fight(time: number): void {
    const { left, right, floor } = this.arena;
    if (this.fallenUntil > 0 && time >= this.fallenUntil) this.rise(time);

    if (this.down) {
      this.harmless = true;
      this.setFrame(3);
      this.body.setVelocity(0, (floor - 44 - this.y) * 6);
      this.shield.setAlpha(0);
      return;
    }
    if (this.world.resonatorsAlive() === 0) {
      this.fallenUntil = time + 6200;
      sfx.play('bell');
      this.world.jolt(260, 0.008);
      bus.emit('toast', { text: 'His shield is down. Strike now.' });
      return;
    }
    // Each resonator that breaks throws him off his beat.
    const ringing = this.world.resonatorsAlive();
    if (ringing < this.ringing) this.nextAt = Math.max(this.nextAt, time + 2300);
    this.ringing = ringing;

    // He drifts across the ledges the player has to climb, so his attacks
    // hurt but brushing past him does not.
    this.harmless = true;
    this.face();
    const mid = (left + right) / 2;
    const span = (right - left) * 0.34;
    const x = mid + Math.sin(time * (0.0006 + this.movement * 0.00018)) * span;
    this.body.setVelocity(
      (x - this.x) * 2.5,
      (this.hoverY + Math.sin(time * 0.002) * 14 - this.y) * 3,
    );
    this.shield.setPosition(this.x, this.y).setAlpha(0.55 + Math.sin(time * 0.01) * 0.25);

    if (time < this.nextAt) {
      if (this.nextAt - time < 420) this.setFrame(1);
      return;
    }
    this.setFrame(2);
    this.nextAt = time + [2700, 2400, 2100][this.movement];
    this.volley += 1;
    if (this.volley % 2 === 0) {
      // Ground wave from the bell: jump it.
      sfx.play('bell');
      this.world.jolt(120, 0.005);
      // Never raise a wave right under the player: there is no dodging that.
      for (const [x, speed] of [
        [left + 24, 250],
        [right - 24, -250],
      ]) {
        if (Math.abs(this.player.x - x) > 130) new Packet(this.world, x, floor - 13, speed);
      }
    } else {
      const aim = Math.atan2(this.player.y - this.y, this.player.x - this.x);
      for (let i = 0; i <= this.movement; i++) {
        const a = aim + (i - this.movement / 2) * 0.3;
        new Packet(this.world, this.x, this.y, Math.cos(a) * 225, Math.sin(a) * 225, 0xffdf9c);
      }
      sfx.play('shoot');
    }
  }

  private rise(time: number): void {
    this.fallenUntil = 0;
    this.nextAt = time + 1500;
    this.world.resetResonators();
  }

  protected open(): boolean {
    return this.down;
  }

  protected override wounded(time: number): void {
    // Every third hit ends a movement.
    if (this.hp % 3 === 0) {
      this.rise(time);
      // A breath between movements: this is the longest fight in the game.
      gameState.heal(2);
      this.world.barkOnce(
        `movement-${this.hp}`,
        'The Conductor',
        this.hp === 6
          ? 'You still hear it, then. Good. I tuned you well.'
          : 'Nineteen people, Wren. And you put the wrong man away for it.',
      );
    }
  }
}

/** One of the three resonators that hold up the Conductor's shield. */
export class Resonator extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;
  intact = true;

  constructor(world: GameScene, x: number, y: number) {
    super(world, x, y, TEX.core);
    world.add.existing(this).setScale(SCALE).setDepth(9);
    world.physics.add.existing(this, true);
    this.body.setSize(36, 52);
    world.groups.resonators.add(this);
  }

  smash(): boolean {
    if (!this.intact) return false;
    this.intact = false;
    this.setTint(0x3a3f4a);
    sfx.play('shatter');
    burst(this.scene, this.x, this.y, 0xe8b23a, 16, { speed: 240 });
    return true;
  }

  restore(): void {
    this.intact = true;
    this.clearTint();
  }
}
