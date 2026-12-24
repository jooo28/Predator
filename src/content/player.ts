import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TUNING } from '@/config/physics';
import { sfx } from '@/core/audio';
import { bus } from '@/core/EventBus';
import { burst, SCALE } from '@/core/sprite';
import { TEX } from '@/core/textures';
import type { Anchor } from '@/entities/devices';
import { Player } from '@/entities/Player';
import { Quill } from '@/entities/Quill';
import { input } from '@/systems/InputManager';
import type { GameScene } from '@/scenes/GameScene';

export interface PlayerSpec {
  texture: string;
  body: { width: number; height: number; offsetX: number; offsetY: number };
  anims: Record<'idle' | 'run' | 'jump' | 'fall' | 'hurt' | 'dash' | 'throw' | 'line', number[]>;
  runFrameRate: number;
}

export const PLAYER_SPEC: PlayerSpec = {
  texture: TEX.hero,
  body: { width: 18, height: 42, offsetX: 29, offsetY: 22 },
  anims: {
    idle: [0, 1, 2, 3],
    run: [4, 5, 6, 7, 8, 9, 10, 11],
    jump: [12],
    fall: [13],
    dash: [14],
    throw: [15],
    line: [16],
    hurt: [17],
  },
  runFrameRate: 15,
};

/** Distance from the sprite's centre to its feet, world units. */
export const FEET = 31;

const QUILL_COOLDOWN = 360;
const LINE_SPEED = 660;
const LINE_REACH = 300;
const SENSE_DRAIN = 13;
const SENSE_REFILL = 24;
const SCARF = 9;

/**
 * The Predator. On top of the base controller: an air jump, the lunge, thrown
 * quills, the grappling line and echo sense, plus the amber scarf that makes
 * the hero readable in any darkness.
 */
export class Predator extends Player {
  sensing = false;
  senseEnergy = 100;

  private airJumps = 1;
  private dashCharges = 1;
  private dashLeft = 0;
  private dashCooldown = 0;
  private ghostTimer = 0;
  private readyNotified = true;
  private nextThrow = 0;
  private hook?: Anchor;
  private hookTime = 0;
  private hookStuck = 0;
  private target?: Anchor;
  private line: Phaser.GameObjects.Graphics;
  private scarf: Phaser.GameObjects.Graphics;
  private knots: Array<{ x: number; y: number; px: number; py: number }>;

  constructor(
    private world: GameScene,
    x: number,
    y: number,
  ) {
    super(world, x, y, PLAYER_SPEC);
    this.line = world.add.graphics().setDepth(DEPTH.player - 1);
    this.scarf = world.add.graphics().setDepth(DEPTH.player + 1);
    this.knots = Array.from({ length: SCARF }, (_, i) => ({
      x: x - i * 4,
      y: y - 16,
      px: x - i * 4,
      py: y - 16,
    }));
    this.once('destroy', () => {
      this.line.destroy();
      this.scarf.destroy();
    });
  }

  override update(time: number, delta: number): void {
    if (this.dead) return;
    const dt = Math.min(delta, 40);

    if (!this.isDashing && this.dashCooldown > 0)
      this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.body.blocked.down && !this.isDashing) this.refill();

    this.updateTarget();
    if (input.consumeUse() && !this.world.useNearby()) this.fireLine();
    if (input.consumeDash() && !this.isDashing && this.dashCharges > 0 && this.dashCooldown <= 0)
      this.startDash();
    if (input.consumeThrow() && time > this.nextThrow) this.throwQuill(time);
    if (input.consumeSense()) this.setSense(!this.sensing);

    this.updateSense(dt);
    if (this.isDashing) this.updateDash(dt);
    if (this.isGrappling) this.updateLine(dt);

    super.update(time, delta);

    const ready = this.dashCharges > 0 && this.dashCooldown <= 0 && !this.isDashing;
    if (ready !== this.readyNotified) {
      this.readyNotified = ready;
      bus.emit('player:dashed', { ready });
    }
  }

  private refill(): void {
    this.airJumps = 1;
    this.dashCharges = 1;
  }

  /* ------------------------------------------------------------- lunge */

  private startDash(): void {
    this.releaseLine(false);
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir !== 0) {
      this.facing = dir;
      this.setFlipX(dir < 0);
    }
    this.isDashing = true;
    this.dashCharges -= 1;
    this.dashLeft = TUNING.dashMs;
    this.dashCooldown = TUNING.dashCooldownMs;
    this.ghostTimer = 0;
    this.body.setAllowGravity(false);
    this.driveDash();
    sfx.play('dash');
  }

  private driveDash(): void {
    this.body.setMaxVelocity(TUNING.dashSpeed * 1.1, TUNING.maxFall);
    this.body.setVelocity(this.facing * TUNING.dashSpeed, 0);
  }

  private updateDash(dt: number): void {
    this.dashLeft -= dt;
    if (this.dashLeft <= 0) {
      this.endDash();
      return;
    }
    this.driveDash();
    this.ghostTimer -= dt;
    if (this.ghostTimer > 0) return;
    this.ghostTimer = 30;
    const ghost = this.scene.add
      .image(this.x, this.y, this.texture.key, 14)
      .setScale(SCALE)
      .setFlipX(this.flipX)
      .setDepth(DEPTH.player - 1)
      .setTintFill(0xe8b23a)
      .setAlpha(0.32);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 220,
      onComplete: () => ghost.destroy(),
    });
  }

  private endDash(): void {
    this.isDashing = false;
    this.dashLeft = 0;
    this.body.setAllowGravity(true);
    this.body.setVelocityX(this.facing * TUNING.maxRun * 0.85);
  }

  override extendDash(extraMs: number): void {
    if (this.isDashing) this.dashLeft = Math.min(TUNING.dashMs + 95, this.dashLeft + extraMs);
  }

  /* ------------------------------------------------------------- jumps */

  protected override onGroundLanded(): void {
    super.onGroundLanded();
    this.refill();
  }

  protected override tryAirJump(): boolean {
    const boost = TUNING.jumpVelocity * 0.88;
    if (this.airJumps <= 0 || this.body.velocity.y < -boost) return false;
    this.airJumps -= 1;
    this.body.setVelocityY(-boost);
    sfx.play('airJump');
    burst(this.scene, this.x, this.y + 26, 0xe8b23a, 8, { speed: 110, life: 260, gravity: 0 });
    return true;
  }

  override bounce(strength?: number): void {
    super.bounce(strength);
    this.refill();
  }

  override springBounce(): void {
    if (this.isDashing) this.endDash();
    this.releaseLine(false);
    super.springBounce();
    this.refill();
  }

  /* ------------------------------------------------------------- quill */

  private throwQuill(time: number): void {
    this.nextThrow = time + QUILL_COOLDOWN;
    this.throwAnimUntil = time + 170;
    const x = this.x + this.facing * 14;
    const y = this.y - 12;
    const aim = this.world.quillTarget(x, y, this.facing);
    const angle = aim ? Math.atan2(aim.y - y, aim.x - x) : this.facing > 0 ? 0 : Math.PI;
    new Quill(this.world, x, y, angle);
    sfx.play('quill');
  }

  /* -------------------------------------------------------------- line */

  private updateTarget(): void {
    let best: Anchor | undefined;
    let bestCost = Infinity;
    if (!this.isGrappling) {
      for (const anchor of this.world.anchors) {
        const dx = anchor.x - this.x;
        const dy = anchor.y - this.y;
        const dist = Math.hypot(dx, dy);
        if (dist > LINE_REACH || dist < 40 || dy > 10) continue;
        const cost = dist + (dx * this.facing < -8 ? 150 : 0);
        if (cost < bestCost && this.world.clearLine(this.x, this.y - 12, anchor.x, anchor.y + 8)) {
          best = anchor;
          bestCost = cost;
        }
      }
    }
    if (best !== this.target) {
      this.target?.setTargeted(false);
      best?.setTargeted(true);
      this.target = best;
    }
  }

  get canGrapple(): boolean {
    return this.target !== undefined;
  }

  private fireLine(): void {
    if (!this.target || this.isGrappling) return;
    if (this.isDashing) this.endDash();
    this.hook = this.target;
    this.isGrappling = true;
    this.hookTime = 0;
    this.hookStuck = 0;
    this.body.setAllowGravity(false);
    this.facing = this.hook.x < this.x ? -1 : 1;
    this.setFlipX(this.facing < 0);
    sfx.play('grapple');
  }

  private updateLine(dt: number): void {
    const hook = this.hook!;
    const dx = hook.x - this.x;
    const dy = hook.y + 22 - this.y;
    const dist = Math.hypot(dx, dy);
    this.hookTime += dt;
    this.hookStuck = this.body.speed < 60 && this.hookTime > 60 ? this.hookStuck + dt : 0;
    if (dist < 20 || this.hookTime > 900 || this.hookStuck > 120 || input.consumeJump()) {
      this.releaseLine(true);
      return;
    }
    this.body.setMaxVelocity(LINE_SPEED * 1.2, LINE_SPEED * 1.2);
    this.body.setVelocity((dx / dist) * LINE_SPEED, (dy / dist) * LINE_SPEED);
  }

  /** Let go. A finished swing throws the player up and onward. */
  private releaseLine(fling: boolean): void {
    if (!this.isGrappling) return;
    this.isGrappling = false;
    this.hook = undefined;
    this.body.setAllowGravity(true);
    if (!fling) return;
    this.body.setVelocity(this.facing * 210, -470);
    this.jumpCutDone = true;
    this.refill();
  }

  /* ------------------------------------------------------------- sense */

  setSense(on: boolean): void {
    if (on === this.sensing || (on && this.senseEnergy < 12)) return;
    this.sensing = on;
    sfx.play(on ? 'senseOn' : 'senseOff');
    this.world.applySense(on);
    bus.emit('sense:changed', { active: on, energy: this.senseEnergy });
  }

  addSense(amount: number): void {
    this.senseEnergy = Math.min(100, this.senseEnergy + amount);
  }

  private updateSense(dt: number): void {
    const before = Math.round(this.senseEnergy);
    this.senseEnergy = Phaser.Math.Clamp(
      this.senseEnergy + ((this.sensing ? -SENSE_DRAIN : SENSE_REFILL) * dt) / 1000,
      0,
      100,
    );
    if (this.sensing && this.senseEnergy === 0) this.setSense(false);
    if (Math.round(this.senseEnergy) !== before) {
      bus.emit('sense:changed', { active: this.sensing, energy: this.senseEnergy });
    }
  }

  override kill(): void {
    this.releaseLine(false);
    super.kill();
  }

  /* ------------------------------------------------------------- scarf */

  /** Called after physics so the scarf and line meet the body exactly. */
  drawTrail(delta: number): void {
    const dt = Math.min(delta, 34) / 1000;
    const dashing = this.anims.currentAnim?.key === 'player-dash';
    const nx = this.x - this.facing * (dashing ? -8 : 2);
    const ny = this.y - (dashing ? 9 : 14);
    const first = this.knots[0];
    if (Math.hypot(first.x - nx, first.y - ny) > 220) {
      this.knots.forEach((k, i) =>
        Object.assign(k, { x: nx - i * 3, y: ny, px: nx - i * 3, py: ny }),
      );
    }
    const wind = Math.sin(this.scene.time.now * 0.004) * 60 - 70 * this.facing;
    this.knots.forEach((k, i) => {
      if (i === 0) return;
      const vx = (k.x - k.px) * 0.9;
      const vy = (k.y - k.py) * 0.9;
      k.px = k.x;
      k.py = k.y;
      k.x += vx + wind * dt * dt * 9;
      k.y += vy + (300 + Math.sin(this.scene.time.now * 0.011 + i) * 420) * dt * dt;
    });
    for (let pass = 0; pass < 4; pass++) {
      Object.assign(first, { x: nx, y: ny, px: nx, py: ny });
      for (let i = 1; i < SCARF; i++) {
        const a = this.knots[i - 1];
        const b = this.knots[i];
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const pull = (d - 5) / d;
        b.x -= (b.x - a.x) * pull;
        b.y -= (b.y - a.y) * pull;
      }
    }
    this.scarf.clear().setAlpha(this.alpha);
    for (let i = 1; i < SCARF; i++) {
      const a = this.knots[i - 1];
      const b = this.knots[i];
      this.scarf
        .lineStyle(5.4 - i * 0.28, i % 3 === 0 ? 0xc48a22 : 0xe8b23a, 1)
        .lineBetween(a.x, a.y, b.x, b.y);
      this.scarf.fillStyle(0xe8b23a).fillCircle(b.x, b.y, 2.5 - i * 0.13);
    }
    this.line.clear();
    if (this.isGrappling && this.hook) {
      this.line
        .lineStyle(1.6, 0xd9e2ec, 0.95)
        .lineBetween(this.x + this.facing * 8, this.y - 26, this.hook.x, this.hook.y + 8);
    }
  }
}

/** Swap this for your own subclass to change how the hero moves. */
export function createPlayer(scene: GameScene, x: number, y: number): Predator {
  return new Predator(scene, x, y);
}
