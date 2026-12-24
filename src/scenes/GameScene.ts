import Phaser from 'phaser';
import { enhanceNpcDialogue, requestAdaptiveHint } from '@/ai/oracle';
import { DEPTH, GAME, RENDER, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { createPlayer, FEET, type Predator } from '@/content/player';
import { sfx } from '@/core/audio';
import { bus } from '@/core/EventBus';
import { createScenery, type Scenery } from '@/core/scenery';
import { burst, SCALE } from '@/core/sprite';
import { TEX } from '@/core/textures';
import type { Boss, Resonator } from '@/entities/bosses';
import type { BreakableBlock } from '@/entities/BreakableBlock';
import type { Checkpoint } from '@/entities/Checkpoint';
import type { Clue } from '@/entities/Clue';
import type { Coin } from '@/entities/Coin';
import type {
  Anchor,
  Gate,
  Laser,
  Lever,
  Searchlight,
  Shade,
  TriggerSpec,
  Usable,
} from '@/entities/devices';
import type { Enemy, HitKind } from '@/entities/Enemy';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Packet } from '@/entities/Packet';
import type { Quill } from '@/entities/Quill';
import type { Spring } from '@/entities/Spring';
import { chapterOf, getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { save } from '@/systems/SaveManager';
import { settings } from '@/systems/Settings';
import { TuningPanel } from '@/ui/TuningPanel';
import { clampPlatformCarry } from '@/utils/math';
import { computeRank, defaultParSeconds } from '@/utils/rank';
import type { LevelDef, RunResult, SpawnSpec } from '@/types';

type Group = Phaser.Physics.Arcade.Group;
type StaticGroup = Phaser.Physics.Arcade.StaticGroup;

export interface WorldGroups {
  coins: Group;
  fragments: Group;
  enemies: Group;
  projectiles: Group;
  quills: Group;
  platforms: Group;
  npcs: StaticGroup;
  springs: StaticGroup;
  hazards: StaticGroup;
  breakables: StaticGroup;
  checkpoints: StaticGroup;
  levers: StaticGroup;
  gates: StaticGroup;
  lamps: StaticGroup;
  resonators: StaticGroup;
}

interface GameSceneData {
  levelId?: string;
}

/**
 * A chapter in play: builds the world, owns the player, and resolves every
 * interaction between them.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Predator;
  levelDef!: LevelDef;

  anchors: Anchor[] = [];
  usables: Usable[] = [];
  gates: Gate[] = [];
  lasers: Laser[] = [];
  searchlights: Searchlight[] = [];
  shades: Shade[] = [];
  /** ms of unpaused play since the scene started; drives every timed device. */
  clock = 0;

  private finished = false;
  private dying = false;
  private hitstopUntil = 0;
  private tuning?: TuningPanel;
  private scenery?: Scenery;
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();
  private senseListeners: Array<(on: boolean) => void> = [];
  private senseTint?: Phaser.GameObjects.Rectangle;
  private timedSignals = new Set<string>();
  private triggers: TriggerSpec[] = [];
  private exposure = 0;
  private exposedThisFrame = false;
  private lastExposure = -1;
  private lastPrompt = '';
  private chaser?: {
    pos: number;
    end: number;
    sprite: Phaser.GameObjects.TileSprite;
    body: Phaser.GameObjects.Rectangle;
  };
  private gantry?: { sprite: Phaser.GameObjects.Image; nextAt: number; live: boolean };
  private darkness?: Phaser.GameObjects.Image;
  private bossFight = false;

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }
    if (gameState.currentLevelId !== def.id) gameState.startLevel(def.id);

    this.levelDef = def;
    this.finished = false;
    this.dying = false;
    this.hitstopUntil = 0;
    this.clock = 0;
    this.exposure = 0;
    this.lastExposure = -1;
    this.lastPrompt = '';
    this.bossFight = false;
    this.chaser = undefined;
    this.gantry = undefined;
    this.darkness = undefined;
    this.platformPrev.clear();
    this.timedSignals.clear();
    this.anchors = [];
    this.usables = [];
    this.gates = [];
    this.lasers = [];
    this.searchlights = [];
    this.shades = [];
    this.triggers = [];
    this.senseListeners = [];
    input.clearTransient();

    this.physics.world.gravity.y = TUNING.gravity;
    this.cameras.main.setZoom(RENDER);

    const theme = resolveTheme(def.theme);
    this.scenery = createScenery(this, def.theme ?? 'rooftops', theme);
    sfx.playMusic(theme.music);
    sfx.playAmbience(theme.ambience);

    const drifting = () => this.physics.add.group({ allowGravity: false });
    const fixed = () => this.physics.add.staticGroup();
    this.groups = {
      coins: drifting(),
      fragments: drifting(),
      projectiles: drifting(),
      quills: drifting(),
      platforms: drifting(),
      enemies: this.physics.add.group(),
      npcs: fixed(),
      springs: fixed(),
      hazards: fixed(),
      breakables: fixed(),
      checkpoints: fixed(),
      levers: fixed(),
      gates: fixed(),
      lamps: fixed(),
      resonators: fixed(),
    };

    this.level = new LevelManager(this, def);
    this.level.build();
    this.level.echoes
      .getChildren()
      .forEach((c) => ((c.body as Phaser.Physics.Arcade.StaticBody).enable = false));

    const cp = gameState.checkpoint?.levelId === def.id ? gameState.checkpoint : null;
    const start = this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    const spawn = cp ?? { x: start.x, y: start.y + this.level.tileSize / 2 - FEET };
    if (cp) this.activateNearestCheckpoint(cp.x, cp.y);

    this.player = createPlayer(this, spawn.x, spawn.y);
    this.setupAtmosphere();
    this.setupChaser(spawn);
    this.setupCamera();
    this.setupCollisions();

    // The HUD is a parallel scene so it never scrolls or fades with the camera.
    this.scene.launch(SCENES.HUD, { levelId: def.id, hint: cp ? undefined : def.hint });
    bus.emit('level:started', { levelId: def.id, name: def.name });

    this.setupOdile();
    this.bindKeys();
    this.saveRun();

    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.lateUpdate, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.lateUpdate, this);
      this.scene.stop(SCENES.HUD);
      this.tuning?.destroy();
      this.tuning = undefined;
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;
    this.scenery?.update(time, delta);
    this.physics.world.gravity.y = TUNING.gravity;
    if (this.finished || this.dying) return;

    // Brief freeze on heavy impacts.
    if (time < this.hitstopUntil) return;
    if (this.physics.world.isPaused) this.physics.world.resume();

    const dt = Math.min(delta, 50);
    gameState.levelTimeMs += dt;
    this.clock += dt;

    this.player.update(time, delta);
    this.carryRiders();
    this.updateDevices(dt);
    this.updateTriggers();
    this.updatePrompt();
    this.updateChaser(dt);
    this.updateGantry();

    if (this.player.y > this.level.heightPx + 90) this.killPlayer();
  }

  private lateUpdate(_time: number, delta: number): void {
    this.player?.drawTrail(delta);
    this.darkness?.setPosition(this.player.x, this.player.y - 8);
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(
      0,
      0,
      Math.max(this.level.widthPx, GAME.WIDTH),
      Math.max(this.level.heightPx, GAME.HEIGHT),
    );
    cam.startFollow(this.player, false, 0.12, 0.12, 0, 20);
    cam.setDeadzone(90, 70);
    if (!settings.calm) cam.fadeIn(420, 3, 5, 9);
  }

  private setupAtmosphere(): void {
    const cam = this.cameras.main;
    this.senseTint = this.add
      .rectangle(cam.width / 2, cam.height / 2, GAME.WIDTH + 8, GAME.HEIGHT + 8, 0x4f86a6, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.senseLayer);
    const dark = this.levelDef.darkness ?? 0;
    if (dark > 0) {
      this.darkness = this.add
        .image(this.player.x, this.player.y, TEX.darkness)
        .setScale(5)
        .setAlpha(dark)
        .setDepth(DEPTH.darkness);
      this.onSense(this.darkness, (on) => {
        this.tweens.add({ targets: this.darkness, alpha: on ? dark * 0.45 : dark, duration: 260 });
      });
    }
    const spec = (this.levelDef.objects ?? []).find((o) => o.type === 'gantry');
    if (spec) {
      const sprite = this.add
        .image(-200, spec.y * 32 + 16, TEX.gantry)
        .setScale(SCALE * 1.05)
        .setDepth(DEPTH.hazards);
      this.gantry = { sprite, nextAt: Number(spec.every ?? 3400), live: false };
    }
  }

  private setupChaser(spawn: { x: number; y: number }): void {
    const spec = this.levelDef.chaser;
    if (!spec) return;
    const water = spec.kind === 'water';
    const cp = gameState.checkpoint !== null;
    // After a respawn it restarts a fair distance behind the checkpoint.
    const pos = water
      ? cp
        ? Math.min(spec.start * 32, spawn.y + 230)
        : spec.start * 32
      : cp
        ? Math.max(spec.start * 32, spawn.x - 420)
        : spec.start * 32;
    const w = this.level.widthPx;
    const h = this.level.heightPx;
    const body = water
      ? this.add.rectangle(0, pos + 16, w, h, 0x16302c, 0.93).setOrigin(0)
      : this.add.rectangle(pos - 16, 0, 1400, h, 0x050305, 0.96).setOrigin(1, 0);
    const sprite = water
      ? this.add.tileSprite(0, pos, w, 32, TEX.wave).setOrigin(0, 0.5)
      : this.add
          .tileSprite(pos, 0, 64, h, TEX.fog)
          .setOrigin(0.5, 0)
          .setTint(0xff5a30)
          .setBlendMode(Phaser.BlendModes.ADD);
    body.setDepth(DEPTH.effects - 2);
    sprite.setDepth(DEPTH.effects - 1);
    this.chaser = { pos, end: spec.end * 32, sprite, body };
  }

  private setupCollisions(): void {
    const { physics, player, groups, level } = this;
    const oneWay = () => {
      if (player.isGrappling) return false;
      if (player.isDroppingThrough(this.time.now)) return false;
      if (player.body.velocity.y >= -10 && player.wantsDropThrough()) {
        player.beginDropThrough(this.time.now);
        return false;
      }
      return true;
    };
    physics.add.collider(player, level.solids);
    physics.add.collider(player, groups.gates);
    physics.add.collider(player, level.oneways, undefined, oneWay);
    physics.add.collider(player, level.echoes, undefined, oneWay);
    physics.add.collider(player, groups.platforms, undefined, () => !player.isGrappling);
    physics.add.collider(player, groups.breakables, undefined, (_p, object) => {
      if (!player.isDashing) return true;
      this.handleBreakable(object as BreakableBlock);
      return false;
    });

    physics.add.collider(groups.enemies, level.solids);
    physics.add.collider(groups.enemies, level.oneways);
    physics.add.collider(groups.enemies, groups.breakables);
    physics.add.collider(groups.enemies, groups.gates);
    physics.add.collider(groups.enemies, groups.platforms);

    const stop = (object: unknown) => (object as Packet).pop();
    physics.add.collider(groups.projectiles, level.solids, stop);
    physics.add.collider(groups.projectiles, groups.breakables, stop);
    physics.add.collider(groups.projectiles, groups.gates, stop);

    const spend = (object: unknown) => {
      const quill = object as Quill;
      if (!quill.active) return;
      burst(this, quill.x, quill.y, 0xdfe7f0, 4, { speed: 110, life: 200 });
      quill.destroy();
    };
    physics.add.collider(groups.quills, level.solids, spend);
    physics.add.collider(groups.quills, groups.gates, spend);
    physics.add.collider(groups.quills, groups.breakables, spend);
    physics.add.overlap(groups.quills, groups.levers, (q, lever) => {
      (lever as Lever).use();
      spend(q);
    });
    physics.add.overlap(groups.quills, groups.lamps, (q, lamp) => {
      if (!(lamp as Searchlight).smash()) return;
      gameState.markConsumed((lamp as Searchlight).spawnIndex);
      this.reward((lamp as Searchlight).x, (lamp as Searchlight).y, 100);
      spend(q);
    });
    physics.add.overlap(groups.quills, groups.resonators, (q, core) => {
      if (!(core as Resonator).smash()) return;
      this.reward((core as Resonator).x, (core as Resonator).y, 50);
      spend(q);
    });
    physics.add.overlap(groups.quills, groups.enemies, (q, enemy) => {
      if (!(enemy as Enemy).alive || !(q as Quill).active) return;
      spend(q);
      this.strike(enemy as Enemy, 'quill');
    });
    physics.add.overlap(groups.quills, groups.projectiles, (q, packet) => {
      (packet as Packet).pop();
      spend(q);
    });

    physics.add.overlap(player, groups.coins, (_p, o) => this.handleCoin(o as Coin));
    physics.add.overlap(player, groups.fragments, (_p, o) => this.handleClue(o as Clue));
    physics.add.overlap(player, groups.checkpoints, (_p, o) =>
      this.handleCheckpoint(o as Checkpoint),
    );
    physics.add.overlap(player, groups.enemies, (_p, o) => this.handleEnemy(o as Enemy));
    physics.add.overlap(player, groups.projectiles, (_p, o) => this.handleProjectile(o as Packet));
    physics.add.overlap(player, groups.hazards, () => this.killPlayer());
    physics.add.overlap(player, groups.springs, (_p, o) => this.handleSpring(o as Spring));
    physics.add.overlap(player, groups.npcs, (_p, o) => (o as Npc).talk(this.time.now));
    if (this.level.goal) physics.add.overlap(player, this.level.goal, () => this.reachGoal());
  }

  private bindKeys(): void {
    const keys = this.input.keyboard;
    const once = (fn: () => void) => (event: KeyboardEvent) => {
      if (!event.repeat) fn();
    };
    keys?.on(
      'keydown-ESC',
      once(() => this.pauseGame()),
    );
    keys?.on(
      'keydown-P',
      once(() => this.pauseGame()),
    );
    keys?.on(
      'keydown-R',
      once(() => this.restartChapter()),
    );
    keys?.on(
      'keydown-M',
      once(() => bus.emit('toast', { text: sfx.toggleMute() ? 'Sound off' : 'Sound on' })),
    );
    keys?.on('keydown-BACKTICK', () => {
      this.tuning ??= new TuningPanel();
      this.tuning.toggle();
    });
  }

  restartChapter(): void {
    if (this.finished || this.dying) return;
    gameState.restartLevel();
    this.scene.restart({ levelId: this.levelDef.id });
  }

  /** Optional AI track: Odile reacts to how the run is going. Offline is fine. */
  private setupOdile(): void {
    const ctx = {
      levelId: this.levelDef.id,
      levelName: this.levelDef.name,
      deaths: gameState.deaths,
      fragments: gameState.fragments,
      fragmentsTotal: gameState.fragmentsTotal,
    };
    const odile = this.groups.npcs.getChildren().find((c) => (c as Npc).npcName === 'Odile') as
      Npc | undefined;
    if (odile) enhanceNpcDialogue(odile, ctx);
    if (gameState.deaths >= 2 && gameState.deaths % 2 === 0) {
      this.time.delayedCall(900, () => {
        if (!this.finished && !this.dying) requestAdaptiveHint(ctx);
      });
    }
  }

  private activateNearestCheckpoint(x: number, y: number): void {
    for (const child of this.groups.checkpoints.getChildren()) {
      const cp = child as Checkpoint;
      if (Math.hypot(cp.x - x, cp.floorY - y) < 60) cp.activate(true);
    }
  }

  private saveRun(): void {
    if (chapterOf(this.levelDef.id) === 0) return;
    save.setCurrent(this.levelDef.id, gameState.serialize());
  }

  /* ----------------------------------------------------------- signals */

  hasSignal(id: string): boolean {
    return gameState.signals.has(id) || this.timedSignals.has(id);
  }

  fireSignal(id: string, permanent = true): void {
    if (permanent) gameState.signals.add(id);
    else this.timedSignals.add(id);
    this.gates.forEach((gate) => gate.refresh());
  }

  dropSignal(id: string): void {
    this.timedSignals.delete(id);
    this.gates.forEach((gate) => gate.refresh());
  }

  addTrigger(spec: SpawnSpec, index: number): void {
    const text = (v: unknown) => (typeof v === 'string' ? v : undefined);
    this.triggers.push({
      x: spec.x * 32,
      minY: Number(spec.top ?? -10) * 32,
      maxY: Number(spec.bottom ?? 999) * 32,
      who: text(spec.who),
      text: text(spec.text),
      objective: text(spec.objective),
      signal: text(spec.signal),
      key: `t${index}`,
    });
  }

  private updateTriggers(): void {
    for (const t of this.triggers) {
      if (gameState.seen.has(t.key)) continue;
      if (this.player.x < t.x || this.player.y < t.minY || this.player.y > t.maxY) continue;
      gameState.seen.add(t.key);
      if (t.objective) bus.emit('objective', { text: t.objective });
      if (t.text) bus.emit('bark', { who: t.who ?? 'Odile', text: t.text });
      if (t.signal) this.fireSignal(t.signal);
    }
  }

  barkOnce(key: string, who: string, text: string): void {
    if (gameState.seen.has(key)) return;
    gameState.seen.add(key);
    bus.emit('bark', { who, text });
  }

  /* -------------------------------------------------------- echo sense */

  onSense(owner: Phaser.GameObjects.GameObject, fn: (on: boolean) => void): void {
    this.senseListeners.push((on) => {
      if (owner.active) fn(on);
    });
  }

  applySense(on: boolean): void {
    this.tweens.add({ targets: this.senseTint, fillAlpha: on ? 0.2 : 0, duration: 240 });
    this.level.echoes
      .getChildren()
      .forEach((c) => ((c.body as Phaser.Physics.Arcade.StaticBody).enable = on));
    this.senseListeners.forEach((fn) => fn(on));
    if (!on || settings.calm) return;
    const ring = this.add
      .image(this.player.x, this.player.y, TEX.ring)
      .setTint(0xbfe0ef)
      .setScale(0.1)
      .setDepth(DEPTH.effects);
    this.tweens.add({
      targets: ring,
      scale: 4.4,
      alpha: 0,
      duration: 850,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  /* ----------------------------------------------------------- stealth */

  clearLine(x0: number, y0: number, x1: number, y1: number): boolean {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    for (let d = 10; d < dist - 14; d += 10) {
      if (this.level.isSolidAt(x0 + ((x1 - x0) * d) / dist, y0 + ((y1 - y0) * d) / dist))
        return false;
    }
    return true;
  }

  get playerHidden(): boolean {
    return this.shades.some((s) => s.area.contains(this.player.x, this.player.y));
  }

  /** Can a watcher at (x, y) with this field of view see the player? */
  canBeSeen(x: number, y: number, inView: (dx: number, dy: number) => boolean): boolean {
    const p = this.player;
    if (!p || p.dead || this.finished || !inView(p.x - x, p.y - y)) return false;
    return !this.playerHidden && this.clearLine(x, y, p.x, p.y);
  }

  expose(delta: number, perSecond: number): void {
    this.exposedThisFrame = true;
    if (this.exposure === 0) sfx.play('select');
    this.exposure += (perSecond * Math.min(delta, 50)) / 1000;
  }

  private updateExposure(dt: number): void {
    if (!this.exposedThisFrame) this.exposure = Math.max(0, this.exposure - dt / 700);
    this.exposedThisFrame = false;
    const value = Math.min(1, Math.round(this.exposure * 20) / 20);
    const hidden = this.playerHidden;
    const stamp = value + (hidden ? 2 : 0);
    if (stamp !== this.lastExposure) {
      this.lastExposure = stamp;
      bus.emit('exposure:changed', { value, hidden });
    }
    if (this.exposure < 1) return;
    this.exposure = 0;
    sfx.play('alarm');
    bus.emit('toast', { text: 'You were seen.' });
    this.killPlayer();
  }

  /* ----------------------------------------------------------- devices */

  private updateDevices(dt: number): void {
    this.searchlights.forEach((lamp) => lamp.sweep(dt));
    this.updateExposure(dt);
    const body = this.player.body;
    for (const laser of this.lasers) {
      laser.redraw();
      if (!laser.lethal) continue;
      const a = laser.area;
      if (
        body.right > a.left &&
        body.left < a.right &&
        body.bottom > a.top &&
        body.top < a.bottom
      ) {
        this.wound(a.centerX);
      }
    }
  }

  private nearestUsable(): Usable | undefined {
    let best: Usable | undefined;
    let bestDist = 62;
    for (const item of this.usables) {
      if (!item.active || !item.canUse()) continue;
      const dist = Math.hypot(item.x - this.player.x, (item.y - this.player.y) * 0.7);
      if (dist < bestDist) {
        best = item;
        bestDist = dist;
      }
    }
    return best;
  }

  /** Use key: returns false when there was nothing to use, so the line can fire. */
  useNearby(): boolean {
    const item = this.nearestUsable();
    item?.use();
    return item !== undefined;
  }

  private updatePrompt(): void {
    const text = this.nearestUsable()?.label ?? (this.player.canGrapple ? 'Grapple' : '');
    if (text === this.lastPrompt) return;
    this.lastPrompt = text;
    bus.emit('prompt', { text });
  }

  openPuzzle(id: string, onSolved: () => void): void {
    if (this.finished || this.dying) return;
    input.clearTransient();
    this.scene.pause(SCENES.HUD);
    this.scene.pause();
    this.scene.launch(SCENES.PUZZLE, {
      id,
      onSolved: () => {
        gameState.addScore(250);
        onSolved();
      },
    });
  }

  private updateChaser(dt: number): void {
    const c = this.chaser;
    const spec = this.levelDef.chaser;
    if (!c || !spec) return;
    const step = (spec.speed * dt) / 1000;
    if (spec.kind === 'water') {
      c.pos = Math.max(c.end, c.pos - step);
      // Never falls hopelessly behind, so the pressure stays on.
      if (c.pos > c.end) c.pos = Math.max(c.end, Math.min(c.pos, this.player.y + 420));
      c.sprite.y = c.pos;
      c.sprite.tilePositionX += dt * 0.04;
      c.body.y = c.pos + 14;
      if (this.player.body.bottom - 14 > c.pos) this.killPlayer();
    } else {
      c.pos = Math.min(c.end, c.pos + step);
      if (c.pos < c.end) c.pos = Math.min(c.end, Math.max(c.pos, this.player.x - 640));
      c.sprite.x = c.pos;
      c.sprite.tilePositionY += dt * 0.3;
      c.body.x = c.pos - 10;
      if (this.player.x - 6 < c.pos) this.killPlayer();
      if (Math.random() < dt / 90) {
        burst(
          this,
          c.pos + 4,
          this.cameras.main.scrollY + this.cameras.main.height / 2 + Phaser.Math.Between(-200, 220),
          0xff8a4a,
          5,
          { speed: 210, gravity: 260, life: 600 },
        );
      }
    }
  }

  /** Signal gantries on the train line: a lit warning, then steel at head height. */
  private updateGantry(): void {
    const g = this.gantry;
    if (!g) return;
    const view = this.cameras.main.worldView;
    if (!g.live) {
      const wait = g.nextAt - this.clock;
      if (wait < 900 && wait > 0) {
        g.sprite.setX(view.right - 26).setAlpha(Math.floor(wait / 120) % 2 ? 0.95 : 0.2);
      } else if (wait <= 0) {
        g.live = true;
        g.sprite.setAlpha(1).setX(view.right + 20);
        sfx.play('dash');
      } else g.sprite.setAlpha(0);
      return;
    }
    g.sprite.x -= (430 * Math.min(this.game.loop.delta, 50)) / 1000;
    const b = this.player.body;
    if (
      Math.abs(g.sprite.x - this.player.x) < 26 &&
      b.bottom > g.sprite.y - 15 &&
      b.top < g.sprite.y + 15
    )
      this.wound(g.sprite.x + 20);
    if (g.sprite.x < view.left - 40) {
      g.live = false;
      g.nextAt = this.clock + 2700;
    }
  }

  /** Best thing for a quill to fly at: ahead, in reach, in the open. */
  quillTarget(x: number, y: number, facing: number): { x: number; y: number } | undefined {
    let best: { x: number; y: number } | undefined;
    let bestCost = 440;
    const consider = (tx: number, ty: number, extraReach = 0) => {
      const dx = (tx - x) * facing;
      const dy = Math.abs(ty - y);
      if (dx < 6 || dy > dx * 1.8 + 30) return;
      const cost = Math.hypot(dx, dy) + dy * 0.6 - extraReach;
      if (cost < bestCost && this.clearLine(x, y, tx, ty)) {
        best = { x: tx, y: ty };
        bestCost = cost;
      }
    };
    for (const child of this.groups.enemies.getChildren())
      if ((child as Enemy).alive && !(child as Enemy).disguised)
        consider((child as Enemy).x, (child as Enemy).y);
    for (const child of this.groups.levers.getChildren())
      if ((child as Lever).canUse()) consider((child as Lever).x, (child as Lever).y);
    for (const child of this.groups.resonators.getChildren())
      if ((child as Resonator).intact) consider((child as Resonator).x, (child as Resonator).y);
    for (const lamp of this.searchlights)
      if (lamp.active && !lamp.broken) consider(lamp.x, lamp.y, 190);
    return best;
  }

  /* ------------------------------------------------------------- bosses */

  beginBoss(_boss: Boss): void {
    this.bossFight = true;
    sfx.playMusic('boss');
    sfx.play('bell');
  }

  endBoss(): void {
    this.bossFight = false;
    this.groups.projectiles.clear(true, true);
    sfx.playMusic(resolveTheme(this.levelDef.theme).music);
    this.time.delayedCall(900, () => this.fireSignal('boss'));
  }

  resonatorsAlive(): number {
    return this.groups.resonators.getChildren().filter((r) => (r as Resonator).intact).length;
  }

  resetResonators(): void {
    this.groups.resonators.getChildren().forEach((r) => (r as Resonator).restore());
  }

  /* ------------------------------------------------------- interactions */

  private reward(x: number, y: number, points: number, note = ''): void {
    gameState.addScore(points);
    this.floatingText(x, y - 14, note ? `${note}  +${points}` : `+${points}`);
  }

  private handleCoin(coin: Coin): void {
    if (!coin.collect()) return;
    gameState.markConsumed(coin.spawnIndex);
    gameState.addCoin();
    this.player.addSense(9);
    sfx.play('coin');
  }

  private handleClue(clue: Clue): void {
    if (clue.collected) return;
    if (!this.player.sensing) {
      this.barkOnce(
        'clue-hint',
        'Odile',
        'Something is still ringing there. Use your echo sense and listen.',
      );
      return;
    }
    clue.collect();
    gameState.markConsumed(clue.spawnIndex);
    gameState.addFragment();
    burst(this, clue.x, clue.y, 0xbfe0ef, 16, { speed: 200, gravity: 0, life: 600 });
    const evidence = this.evidenceText(clue.order);
    bus.emit('evidence:found', evidence);
    if (gameState.fragments >= gameState.fragmentsTotal) this.fireSignal('evidence');
  }

  private evidenceText(order: number): { title: string; text: string } {
    return (
      this.registry.get('evidence')?.(this.levelDef.id, order) ?? {
        title: 'A stray echo',
        text: 'Logged to the case file.',
      }
    );
  }

  private handleCheckpoint(checkpoint: Checkpoint): void {
    if (!checkpoint.activate()) return;
    gameState.reachCheckpoint(this.levelDef.id, checkpoint.x, checkpoint.floorY - FEET);
    this.saveRun();
    burst(this, checkpoint.x, checkpoint.floorY - 58, 0xe8b23a, 14, {
      speed: 150,
      gravity: -60,
      life: 700,
    });
    bus.emit('checkpoint:reached', { levelId: this.levelDef.id });
    bus.emit('toast', { text: 'Lamp lit. Progress saved.' });
  }

  private handleBreakable(block: BreakableBlock): void {
    if (!block.shatter()) return;
    this.player.extendDash(55);
    gameState.addScore(25);
    this.jolt(65, 0.004);
    this.hitstop(26);
  }

  private handleProjectile(packet: Packet): void {
    if (!packet.active) return;
    packet.pop();
    if (this.player.isDashing) {
      this.reward(packet.x, packet.y, 25);
      sfx.play('block');
      return;
    }
    this.wound(packet.x);
  }

  private handleEnemy(enemy: Enemy): void {
    if (!enemy.alive) return;
    const player = this.player;
    const stomping = player.body.velocity.y > 40 && player.body.bottom <= enemy.body.top + 22;
    if (stomping || player.isDashing) {
      const result = this.strike(enemy, player.isDashing ? 'dash' : 'stomp');
      if (stomping && !player.isDashing) player.bounce();
      if (result !== 'block' || stomping || player.isDashing) return;
    }
    if (!enemy.harmless) this.wound(enemy.x);
  }

  private strike(enemy: Enemy, kind: HitKind): 'kill' | 'hit' | 'block' {
    const result = enemy.takeHit(kind, this.time.now);
    if (result === 'block') {
      if (!enemy.harmless) sfx.play('block');
      return result;
    }
    sfx.play('hit');
    burst(this, enemy.x, enemy.y, 0xffe0b0, 12, { speed: 230 });
    this.jolt(80, 0.005);
    this.hitstop(result === 'kill' ? 42 : 30);
    if (result === 'hit') {
      this.reward(enemy.x, enemy.y - 30, 50);
      return result;
    }
    const quiet =
      this.exposure === 0 && enemy.type !== '' && this.searchlights.length > 0 && kind === 'dash';
    this.reward(
      enemy.x,
      enemy.y - 20,
      enemy.points + (kind === 'dash' ? 50 : 0),
      quiet ? 'Silent' : '',
    );
    enemy.kill();
    gameState.markConsumed(enemy.spawnIndex);
    this.checkSquad(enemy.squad);
    return result;
  }

  private checkSquad(squad: string | undefined): void {
    if (!squad) return;
    const left = this.groups.enemies
      .getChildren()
      .some((e) => (e as Enemy).alive && (e as Enemy).squad === squad);
    if (!left) this.fireSignal(`clear:${squad}`);
  }

  private handleSpring(spring: Spring): void {
    if (this.finished || this.dying || this.player.body.velocity.y < -50 || !spring.canTrigger())
      return;
    spring.trigger();
    this.player.springBounce();
    burst(this, spring.x, spring.y, 0xdfe8f2, 10, { speed: 160, gravity: -200, life: 500 });
  }

  /* ------------------------------------------------------------- state */

  /** One hit from anything that hurts but does not respawn you. */
  private wound(fromX: number): void {
    if (this.dying || this.finished || !this.player.hurt(fromX, this.time.now)) return;
    burst(this, this.player.x, this.player.y, 0xe2452f, 9);
    this.jolt(120, 0.007);
    if (!gameState.loseLife()) this.fall(false);
  }

  /** Pits, spikes, water, being seen: lose a life and return to the last lamp. */
  private killPlayer(): void {
    if (this.dying || this.finished) return;
    this.fall(gameState.loseLife());
  }

  private fall(alive: boolean): void {
    this.dying = true;
    this.player.kill();
    this.jolt(150, 0.009);
    if (!alive) bus.emit('game:over', { levelId: this.levelDef.id, score: gameState.score });
    if (this.bossFight) bus.emit('boss:changed', null);
    this.time.delayedCall(alive ? 760 : 900, () => {
      if (!alive) {
        this.finishRun('gameover');
        return;
      }
      gameState.rollbackForRespawn();
      this.scene.restart({ levelId: this.levelDef.id });
    });
  }

  private reachGoal(): void {
    if (this.finished || this.dying) return;
    const goal = this.level.goal!;
    if (!goal.needs.every((id) => this.hasSignal(id))) {
      if (this.time.now > this.goalNagAt) {
        this.goalNagAt = this.time.now + 3200;
        bus.emit('toast', { text: goal.locked || 'The way out is locked.' });
      }
      return;
    }
    this.completeLevel();
  }

  private goalNagAt = 0;

  private completeLevel(): void {
    this.finished = true;
    this.player.setSense(false);
    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;

    const rank = computeRank({
      timeMs: gameState.levelTimeMs,
      parSeconds: this.levelDef.parTime ?? defaultParSeconds(this.level.widthTiles),
      deaths: gameState.deaths,
      fragments: gameState.fragments,
      fragmentsTotal: gameState.fragmentsTotal,
    });
    if (chapterOf(this.levelDef.id) > 0) {
      save.recordBest(this.levelDef.id, {
        coins: gameState.levelCoins,
        score: gameState.score,
        fragments: gameState.fragments,
        timeMs: gameState.levelTimeMs,
        rank,
      });
      const next = nextLevel(this.levelDef.id);
      if (next) {
        save.unlock(next.id);
        save.setCurrent(next.id);
      } else {
        save.finish();
        save.setCurrent(this.levelDef.id);
      }
    }

    sfx.play('complete');
    bus.emit('level:complete', { levelId: this.levelDef.id, score: gameState.score });
    if (!settings.calm) this.cameras.main.fadeOut(700, 3, 5, 9);
    this.tweens.add({ targets: this.player, alpha: 0, duration: 500 });
    this.time.delayedCall(780, () => this.finishRun('complete', rank));
  }

  private finishRun(outcome: RunResult['outcome'], rank?: RunResult['rank']): void {
    this.finished = true;
    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.score,
      lives: gameState.lives,
      timeMs: gameState.levelTimeMs,
      fragments: gameState.fragments,
      fragmentsTotal: gameState.fragmentsTotal,
      deaths: gameState.deaths,
      rank,
    };
    this.scene.stop(SCENES.HUD);
    this.scene.start(SCENES.RESULT, result);
  }

  pauseGame(): void {
    if (this.finished || this.dying || !this.scene.isActive()) return;
    input.clearTransient();
    this.saveRun();
    this.scene.pause(SCENES.HUD);
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* ----------------------------------------------------- platform riding */

  private carryRiders(): void {
    const body = this.player.body;
    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      if (!platform.body?.enable) continue;
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if ((dx === 0 && dy === 0) || !body.blocked.down) continue;
      if (Math.abs(body.bottom - platform.body.top) > 8) continue;
      if (body.right <= platform.body.left || body.left >= platform.body.right) continue;

      const carried = clampPlatformCarry(body, dx, dy, this.carryObstacles());
      this.player.x += carried.dx;
      body.position.x += carried.dx;
      this.player.y += carried.dy;
      body.position.y += carried.dy;
    }
  }

  private carryObstacles(): Phaser.Physics.Arcade.StaticBody[] {
    const groups = this.player.isDashing
      ? [this.level.solids, this.groups.gates]
      : [this.level.solids, this.groups.gates, this.groups.breakables];
    return groups
      .flatMap((group) => group.getChildren())
      .map((child) => child.body as Phaser.Physics.Arcade.StaticBody)
      .filter((body) => body?.enable);
  }

  /* ------------------------------------------------------------ effects */

  jolt(duration: number, intensity: number): void {
    if (settings.screenShake && !settings.calm) this.cameras.main.shake(duration, intensity);
  }

  private hitstop(ms: number): void {
    this.hitstopUntil = this.time.now + ms;
    this.physics.world.pause();
    this.time.delayedCall(ms, () => {
      if (this.scene.isActive() && !this.finished) this.physics.world.resume();
    });
  }

  private floatingText(x: number, y: number, label: string): void {
    const text = this.add
      .text(x, y, label, {
        fontFamily: GAME.FONT,
        fontSize: '36px',
        color: '#ffe0a0',
        stroke: '#05080d',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setScale(SCALE)
      .setDepth(DEPTH.effects + 2);
    this.tweens.add({
      targets: text,
      y: y - 26,
      alpha: 0,
      duration: 780,
      ease: 'Quad.easeOut',
      onComplete: () => text.destroy(),
    });
  }
}
