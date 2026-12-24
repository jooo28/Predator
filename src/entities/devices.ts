import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { sfx } from '@/core/audio';
import { burst, SCALE } from '@/core/sprite';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/** A place the grappling line can bite. */
export class Anchor extends Phaser.GameObjects.Image {
  private halo: Phaser.GameObjects.Image;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.anchor);
    scene.add.existing(this).setScale(SCALE).setDepth(DEPTH.items);
    this.halo = scene.add
      .image(x, y, TEX.glow)
      .setTint(0xe8b23a)
      .setScale(0.35)
      .setAlpha(0.25)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.items);
    scene.anchors.push(this);
  }

  setTargeted(on: boolean): void {
    this.halo.setAlpha(on ? 0.95 : 0.25).setScale(on ? 0.5 : 0.35);
  }
}

/** Anything the Use key works on. */
export interface Usable extends Phaser.GameObjects.GameObject {
  x: number;
  y: number;
  readonly label: string;
  canUse(): boolean;
  use(): void;
}

/**
 * A relay. Pull it by hand or hit it with a quill. With `hold` it resets after
 * that many ms, so whatever it opened has to be reached in time.
 */
export class Lever extends Phaser.Physics.Arcade.Sprite implements Usable {
  declare body: Phaser.Physics.Arcade.StaticBody;
  readonly label = 'Throw the relay';
  private thrown = false;

  constructor(
    private world: GameScene,
    x: number,
    y: number,
    readonly signal: string,
    private hold: number,
  ) {
    super(world, x, y, TEX.lever, 0);
    world.add.existing(this).setScale(SCALE).setDepth(DEPTH.items);
    world.physics.add.existing(this, true);
    this.body.setSize(34, 40);
    world.groups.levers.add(this);
    world.usables.push(this);
    if (world.hasSignal(signal)) this.show(true);
  }

  private show(on: boolean): void {
    this.thrown = on;
    this.setFrame(on ? 1 : 0);
  }

  canUse(): boolean {
    return !this.thrown;
  }

  use(): void {
    if (this.thrown) return;
    this.show(true);
    sfx.play('switch');
    burst(this.world, this.x, this.y, 0xe8b23a, 8, { speed: 120 });
    this.world.fireSignal(this.signal, this.hold === 0);
    if (this.hold > 0) {
      this.world.time.delayedCall(this.hold, () => {
        if (!this.active) return;
        this.show(false);
        this.world.dropSignal(this.signal);
        sfx.play('senseOff');
      });
    }
  }
}

/** A machine that opens one of the puzzles in `src/story/puzzles.ts`. */
export class Console extends Phaser.GameObjects.Sprite implements Usable {
  constructor(
    private world: GameScene,
    x: number,
    y: number,
    readonly signal: string,
    readonly puzzle: string,
    readonly label: string,
  ) {
    super(world, x, y + 16, TEX.console, 0);
    this.setOrigin(0.5, 1).setScale(SCALE).setDepth(DEPTH.items);
    world.add.existing(this);
    world.usables.push(this);
    if (world.hasSignal(signal)) this.setFrame(1);
  }

  canUse(): boolean {
    return !this.world.hasSignal(this.signal);
  }

  use(): void {
    this.world.openPuzzle(this.puzzle, () => {
      this.setFrame(1);
      this.world.fireSignal(this.signal);
    });
  }
}

/** A steel shutter. Opens when every signal in `on` has fired. */
export class Gate extends Phaser.GameObjects.TileSprite {
  declare body: Phaser.Physics.Arcade.StaticBody;
  private open = false;
  private readonly restY: number;

  constructor(
    private world: GameScene,
    x: number,
    bottom: number,
    private rows: number,
    readonly needs: string[],
  ) {
    const h = rows * 32;
    super(world, x, bottom - h / 2, 64, h * 2, TEX.gate);
    this.setScale(SCALE).setDepth(DEPTH.tiles - 1);
    this.restY = this.y;
    world.add.existing(this);
    world.physics.add.existing(this, true);
    this.body.setSize(26, h);
    world.groups.gates.add(this);
    world.gates.push(this);
    this.refresh(true);
  }

  refresh(silent = false): void {
    const open = this.needs.every((id) => this.world.hasSignal(id));
    if (open === this.open) return;
    this.open = open;
    this.body.enable = !open;
    this.world.tweens.killTweensOf(this);
    const y = open ? this.restY - this.rows * 32 + 10 : this.restY;
    if (silent) this.y = y;
    else {
      sfx.play('gate');
      this.world.tweens.add({
        targets: this,
        y,
        duration: open ? 480 : 160,
        ease: 'Quad.easeInOut',
      });
    }
  }
}

/** A cutting beam between two emitters. Off, then a thin warning line, then on. */
export class Laser extends Phaser.GameObjects.Graphics {
  readonly area: Phaser.Geom.Rectangle;
  private vertical: boolean;

  constructor(
    private world: GameScene,
    x: number,
    y: number,
    private options: {
      len: number;
      vertical: boolean;
      on: number;
      off: number;
      phase: number;
      disabledBy?: string;
    },
  ) {
    super(world);
    world.add.existing(this).setDepth(DEPTH.hazards);
    this.vertical = options.vertical;
    const long = options.len * 32;
    this.area = options.vertical
      ? new Phaser.Geom.Rectangle(x - 3, y - 16, 6, long)
      : new Phaser.Geom.Rectangle(x - 16, y - 3, long, 6);
    world.lasers.push(this);
  }

  get lethal(): boolean {
    return this.state3() === 'on';
  }

  private state3(): 'on' | 'warn' | 'off' {
    const { on, off, phase, disabledBy } = this.options;
    if (disabledBy && this.world.hasSignal(disabledBy)) return 'off';
    if (off === 0) return 'on';
    const t = (this.world.clock + phase) % (on + off);
    if (t < on) return 'on';
    return t > on + off - 420 ? 'warn' : 'off';
  }

  redraw(): void {
    const { x, y, width, height } = this.area;
    const state = this.state3();
    this.clear();
    this.fillStyle(0x8a98a8);
    if (this.vertical) this.fillRect(x - 5, y, 16, 5).fillRect(x - 5, y + height - 5, 16, 5);
    else this.fillRect(x, y - 5, 5, 16).fillRect(x + width - 5, y - 5, 5, 16);
    if (state === 'off') return;
    const pad = state === 'on' ? 3 : -2.4;
    if (state === 'on')
      this.fillStyle(0xe2452f, 0.25).fillRect(
        x - (this.vertical ? 6 : 0),
        y - (this.vertical ? 0 : 6),
        width + (this.vertical ? 12 : 0),
        height + (this.vertical ? 0 : 12),
      );
    this.fillStyle(state === 'on' ? 0xffd2c4 : 0xe2452f, state === 'on' ? 1 : 0.7);
    if (this.vertical) this.fillRect(x + 3 - pad / 2 - 0.4, y, Math.max(1, pad), height);
    else this.fillRect(x, y + 3 - pad / 2 - 0.4, width, Math.max(1, pad));
  }
}

const BEAM_HALF = 0.2;

/** A sweeping lamp. Being caught fills exposure; a quill puts it out for good. */
export class Searchlight extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;
  private beam: Phaser.GameObjects.Image;
  broken = false;

  constructor(
    private world: GameScene,
    x: number,
    y: number,
    private options: { sweep: number; period: number; phase: number; len: number },
    readonly spawnIndex?: number,
  ) {
    super(world, x, y, TEX.searchlight);
    world.add.existing(this).setScale(SCALE).setDepth(DEPTH.items);
    world.physics.add.existing(this, true);
    this.body.setSize(38, 34);
    world.groups.lamps.add(this);
    this.beam = world.add
      .image(x, y + 10, TEX.beam)
      .setOrigin(0.5, 0)
      .setTint(0xf6e3ae)
      .setAlpha(0.42)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.effects)
      .setScale((options.len * 32 * Math.tan(BEAM_HALF)) / 103, (options.len * 32) / 256);
    world.searchlights.push(this);
  }

  sweep(delta: number): void {
    if (this.broken) return;
    const { sweep, period, phase, len } = this.options;
    const angle = Math.sin(((this.world.clock + phase) / period) * Math.PI * 2) * sweep;
    this.beam.setRotation(-angle);
    const reach = len * 32;
    const seen = this.world.canBeSeen(this.x, this.y + 10, (dx, dy) => {
      if (dy <= 0 || Math.hypot(dx, dy) > reach) return false;
      return Math.abs(Math.atan2(dx, dy) - angle) < BEAM_HALF;
    });
    this.beam.setTint(seen ? 0xff7a55 : 0xf6e3ae);
    if (seen) this.world.expose(delta, 2.1);
  }

  smash(): boolean {
    if (this.broken) return false;
    this.broken = true;
    this.beam.destroy();
    this.setTint(0x555f6b);
    sfx.play('shatter');
    burst(this.world, this.x, this.y + 12, 0xf6e3ae, 14, { speed: 220 });
    return true;
  }
}

/** Deep shade: stand inside and no light can find you. */
export class Shade extends Phaser.GameObjects.Container {
  readonly area: Phaser.Geom.Rectangle;

  constructor(world: GameScene, left: number, bottom: number, tilesWide: number) {
    super(world, 0, 0);
    const w = tilesWide * 32;
    this.area = new Phaser.Geom.Rectangle(left, bottom - 100, w, 100);
    world.add.existing(this).setDepth(DEPTH.player + 2);
    const veil = world.add.graphics();
    for (let i = 0; i < 5; i++)
      veil
        .fillStyle(0x020406, 0.17)
        .fillRect(left + i * 4, bottom - 96 + i * 6, w - i * 8, 96 - i * 6);
    this.add(veil);
    for (let x = left + 34; x < left + w - 20; x += 76) {
      this.add(
        world.add.image(x, bottom, TEX.crate).setOrigin(0.5, 1).setScale(SCALE).setAlpha(0.95),
      );
    }
    world.shades.push(this);
  }
}

/** Fires once when the player passes: a line of dialogue, an objective, a signal. */
export interface TriggerSpec {
  x: number;
  minY: number;
  maxY: number;
  who?: string;
  text?: string;
  objective?: string;
  signal?: string;
  key: string;
}
