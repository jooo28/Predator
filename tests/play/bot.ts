import type { Page } from '@playwright/test';

/**
 * A player made of key presses. It drives the real game through the real
 * keyboard path, stepping the clock itself (without drawing) so that a whole
 * chapter takes seconds. It cannot cheat: it only reads positions and presses
 * keys, and any fall or lost life fails the run where it happened.
 *
 * Everything is in tiles, the unit levels are written in.
 */
export function installBot(): void {
  const w = window as any;
  const game = w.__PREDATOR__;
  const T = 32;
  const DT = 1000 / 60;
  game.loop.stop();
  const systemNow = Date.now;
  const realNow = Date.now.bind(Date);
  let clock = game.loop.time || performance.now();
  let wall = realNow();
  Date.now = () => wall;
  const down = new Set<string>();
  const press = (code: string, isDown: boolean) => {
    if (isDown === down.has(code)) return;
    if (isDown) down.add(code);
    else down.delete(code);
    window.dispatchEvent(
      new KeyboardEvent(isDown ? 'keydown' : 'keyup', { code, key: code, bubbles: true }),
    );
  };
  const S = () => game.scene.getScene('Game');
  const P = () => S().player;
  const playing = () => game.scene.isActive('Game');
  let auto = false;
  let wantSense = false;
  let lastThrow = 0;
  let steps = 0;
  /** Frames left to keep the jump key held. */
  let hop = 0;
  let minLives = 9;
  let started = 0;

  const raw = () => {
    clock += DT;
    wall += DT;
    game.loop.delta = DT;
    game.loop.time = clock;
    game.events.emit('prestep', clock, DT);
    game.events.emit('step', clock, DT);
    game.scene.update(clock, DT);
    game.events.emit('poststep', clock, DT);
  };
  const where = () => {
    const p = P();
    if (!p?.body) return 'the exit';
    return `x=${(p.x / T - 0.5).toFixed(1)} y=${(p.body.bottom / T - 1).toFixed(1)}`;
  };
  const tap = (code: string) => {
    press(code, false);
    press(code, true);
    raw();
    press(code, false);
  };
  const frame = () => {
    if (++steps > 60 * 400) throw new Error(`run too long at ${where()}`);
    const s = S();
    if (playing() && P()?.active && !s.finished) {
      if (P().dead)
        throw new Error(
          `died at ${where()} after ${(s.clock / 1000).toFixed(1)}s, health ${document.querySelectorAll('.hud-health .on').length}`,
        );
      const st = P();
      if (wantSense && !st.sensing && st.senseEnergy > 14) tapQueued('KeyQ');
      else if (!wantSense && st.sensing) tapQueued('KeyQ');
      if (auto && clock - lastThrow > 380 && !st.isGrappling) {
        if (s.quillTarget(st.x + st.facing * 14, st.y - 12, st.facing)) {
          lastThrow = clock;
          tapQueued('KeyJ');
        }
      }
    }
    raw();
    queued.forEach((c) => press(c, false));
    queued.length = 0;
    minLives = Math.min(minLives, document.querySelectorAll('.hud-health .on').length);
  };
  const queued: string[] = [];
  const tapQueued = (code: string) => {
    press(code, true);
    queued.push(code);
  };
  const steer = (dir: number) => {
    press('ArrowRight', dir > 0);
    press('ArrowLeft', dir < 0);
  };
  const toward = (x: number, slack = 5) => {
    const d = (x + 0.5) * T - P().x;
    steer(Math.abs(d) < slack ? 0 : Math.sign(d));
    return d;
  };
  const grounded = () => P().body.blocked.down;
  const until = (ok: () => boolean, ms = 8000, why = '') => {
    for (let t = 0; t < ms; t += DT) {
      if (ok()) return;
      frame();
    }
    throw new Error(`timed out ${why} at ${where()}`);
  };
  const expectRow = (y: number | undefined, label: string) => {
    if (y === undefined) return;
    const row = P().body.bottom / T - 1;
    if (Math.abs(row - y) > 0.4) throw new Error(`${label}: landed at ${where()}, wanted row ${y}`);
  };

  const bot = {
    log: [] as string[],
    where,
    frame,
    wait(ms: number) {
      for (let t = 0; t < ms; t += DT) frame();
    },
    until,
    auto(on: boolean) {
      auto = on;
    },
    sense(on: boolean) {
      wantSense = on;
    },
    /** Wait for enough echo sense to spend. */
    charge(amount = 95) {
      wantSense = false;
      steer(0);
      until(() => P().senseEnergy >= amount, 9000, 'recharging');
    },
    /** Walk to a column. */
    go(x: number, ms = 9000) {
      let last = P().x;
      let still = 0;
      until(
        () => {
          const d = toward(x);
          still = Math.abs(P().x - last) < 0.2 ? still + DT : 0;
          last = P().x;
          if (still > 1500 && Math.abs(d) > 5) throw new Error(`stuck at ${where()} going to ${x}`);
          return Math.abs(d) < 5;
        },
        ms,
        `walking to ${x}`,
      );
      steer(0);
    },
    /** Run to `from`, jump, and land on column x (optionally on row y). */
    hop(
      x: number,
      o: { from?: number; dbl?: boolean; dash?: boolean; y?: number; late?: boolean } = {},
    ) {
      if (o.from !== undefined) {
        const dir = Math.sign(o.from * T + 16 - P().x);
        until(
          () => {
            toward(o.from!, 1);
            return (P().x - o.from! * T - 16) * dir >= -3 && grounded();
          },
          7000,
          `running up to ${o.from}`,
        );
      }
      until(grounded, 3000, 'finding footing');
      press('Space', true);
      let air = 0;
      const trail: string[] = [];
      let jumps = 1;
      let dashed = false;
      for (let t = 0; ; t += DT) {
        if (t > 3500) throw new Error(`never landed from hop to ${x} at ${where()}`);
        toward(x, 6);
        frame();
        const vy = P().body.velocity.y;
        if (t > 60) air += DT;
        if (o.dbl && jumps === 1 && vy > (o.late ? 160 : -40)) {
          press('Space', false);
          frame();
          press('Space', true);
          jumps = 2;
        } else if (o.dash && !dashed && (jumps === 2 || !o.dbl) && vy > -20 && t > 200) {
          tap('ShiftLeft');
          dashed = true;
        }
        trail.push(`${where()} v${Math.round(vy)}${P().sensing ? 's' : ''}`);
        if (air > 120 && grounded()) break;
      }
      press('Space', false);
      steer(0);
      expectRow(o.y, `hop to ${x} (${trail.filter((_, i) => i % 6 === 0).join(', ')})`);
    },
    /** Straight up to a ledge overhead. */
    up(y: number, dbl = false) {
      bot.hop(P().x / T - 0.5, { dbl, y });
    },
    drop() {
      press('ArrowDown', true);
      bot.wait(120);
      press('ArrowDown', false);
      until(grounded, 3000, 'dropping');
    },
    face(dir: number) {
      steer(dir);
      frame();
      frame();
      steer(0);
    },
    lunge(dir: number) {
      until(() => P().dashCooldown <= 0 && P().dashCharges > 0, 2000, 'lunge ready');
      steer(dir);
      tap('ShiftLeft');
      until(() => !P().isDashing, 1500);
      steer(0);
    },
    quill() {
      until(() => clock - lastThrow > 380, 1000);
      lastThrow = clock;
      tap('KeyJ');
    },
    use() {
      tap('KeyE');
    },
    /** Take the line, then fly to column x. */
    swing(
      x: number,
      o: { y?: number; dbl?: boolean; dash?: boolean; at?: [number, number]; early?: number } = {},
    ) {
      until(
        () =>
          P().canGrapple &&
          (!o.at ||
            Math.hypot(P().target.x / T - 0.5 - o.at[0], P().target.y / T - 0.5 - o.at[1]) < 1),
        2500,
        'reaching for the line',
      );
      tap('KeyE');
      until(() => !P().isGrappling, 1500, 'on the line');
      bot.fly(x, o);
    },
    /** Steer an ongoing flight down to column x. */
    fly(x: number, o: { y?: number; dbl?: boolean; dash?: boolean } = {}) {
      let jumped = false;
      let dashed = false;
      for (let t = 0; ; t += DT) {
        if (t > 3500) throw new Error(`never landed from flight to ${x} at ${where()}`);
        toward(x, 6);
        frame();
        const vy = P().body.velocity.y;
        if (o.dbl && !jumped && vy > -20) {
          press('Space', true);
          frame();
          jumped = true;
        } else if (o.dash && !dashed && (jumped || !o.dbl) && vy > -20) {
          tap('ShiftLeft');
          dashed = true;
        }
        if (t > 120 && grounded()) break;
      }
      press('Space', false);
      steer(0);
      expectRow(o.y, `flight to ${x}`);
    },
    /** Fight until a squad is gone. */
    clear(squad: string, ms = 30000) {
      auto = true;
      const left = () =>
        S()
          .groups.enemies.getChildren()
          .filter((e: any) => e.alive && e.squad === squad);
      until(
        () => {
          const foes = left();
          if (foes.length === 0) return true;
          const p = P();
          const foe = foes.sort((a: any, b: any) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
          const d = foe.x - p.x;
          if (Math.abs(d) > 190) steer(Math.sign(d));
          else if (Math.abs(d) < 90 && Math.abs(foe.y - p.y) < 50) {
            steer(Math.sign(d));
            if (p.dashCooldown <= 0 && !p.isDashing) tapQueued('ShiftLeft');
          } else steer(p.facing === Math.sign(d) ? 0 : Math.sign(d));
          return false;
        },
        ms,
        `clearing ${squad}`,
      );
      steer(0);
      auto = false;
    },
    /** Dodge incoming fire by lunging through it or jumping over it. */
    dodge(): boolean {
      const p = P();
      const shot = S()
        .groups.projectiles.getChildren()
        .find((q: any) => {
          const dx = q.x - p.x;
          const closing = dx * (q.body.velocity.x - p.body.velocity.x) < 0;
          return closing && Math.abs(dx) < 80 && Math.abs(q.y - p.y) < 46;
        });
      if (!shot) return false;
      // Waves along the floor are for jumping, not for lunging through.
      const rolling = Math.abs(shot.body.velocity.y) < 1 && shot.y > p.y;
      if (rolling && grounded()) {
        press('Space', false);
        press('Space', true);
        hop = 14;
        return true;
      }
      if (rolling) return true;
      if (p.dashCooldown <= 0 && p.dashCharges > 0 && !p.isDashing) {
        steer(Math.sign(shot.x - p.x));
        tapQueued('ShiftLeft');
      } else if (grounded()) {
        press('Space', false);
        press('Space', true);
      }
      return true;
    },
    boss(
      plan: (api: {
        boss: any;
        p: any;
        steer: (d: number) => void;
        tapQueued: (c: string) => void;
        jump: () => void;
      }) => void,
      ms = 150000,
    ) {
      const find = () =>
        S()
          .groups.enemies.getChildren()
          .find((e: any) => e.title);
      const boss = find();
      until(
        () => {
          if (!boss.alive) return true;
          press('Space', false);
          plan({ boss, p: P(), steer, tapQueued, jump: () => press('Space', true) });
          return false;
        },
        ms,
        `fighting (boss at ${boss.hp} hp)`,
      );
      press('Space', false);
      steer(0);
    },
    finish(x: number) {
      until(
        () => {
          if (S().finished) return true;
          toward(x, 2);
          return false;
        },
        12000,
        'leaving by the exit',
      );
      for (let i = 0; i < 90; i++) raw();
      steer(0);
    },
    ground: () => grounded(),
    /** Board a moving platform when it comes past, then stand still on it. */
    ride({ at, from, x, dbl }: { at: [number, number]; from: number; x: number; dbl?: boolean }) {
      bot.go(from);
      const deck = S()
        .groups.platforms.getChildren()
        .find((d: any) => Math.abs(d.x / T - 0.5 - at[0]) < 5 && Math.abs(d.x / T - 0.5 - x) < 5);
      w.deck = deck;
      let before = { x: deck.x, y: deck.y };
      until(
        () => {
          const vx = deck.x - before.x;
          const vy = deck.y - before.y;
          before = { x: deck.x, y: deck.y };
          return (
            Math.abs(deck.x / T - 0.5 - at[0]) < 0.6 &&
            Math.abs(deck.y / T - 0.5 - at[1]) < 0.7 &&
            (vx > 0.05 || vy < -0.05)
          );
        },
        15000,
        'waiting for a platform',
      );
      bot.hop(deck.x / T - 0.5 + (from < x ? 0.2 : -0.2), { dbl });
      if (Math.abs(P().body.bottom - deck.body.top) > 10)
        throw new Error(`missed the platform at ${where()}`);
    },
    leave({ top, near, to, y }: { top?: number; near?: number; to: number; y: number }) {
      const deck = w.deck;
      until(
        () =>
          top !== undefined ? deck.body.top / T <= top : Math.abs(deck.x / T - 0.5 - near!) < 0.5,
        12000,
        'riding',
      );
      bot.hop(to, { dbl: true, y });
    },
    /** Step onto a spring. */
    launch(x: number, dir: number) {
      until(
        () => {
          toward(x, 3);
          return P().body.velocity.y < -700;
        },
        4000,
        'finding the spring',
      );
      steer(dir);
    },
    clearNear(ms: number) {
      for (let t = 0; t < ms; t += DT) {
        bot.dodge();
        frame();
        press('Space', false);
      }
      steer(0);
    },
    /** Advance under fire. */
    patrolTo(x: number) {
      const dir = Math.sign(x * T + 16 - P().x);
      until(
        () => {
          press('Space', false);
          if (!bot.dodge()) {
            const near = S()
              .groups.enemies.getChildren()
              .find(
                (e: any) =>
                  e.alive &&
                  (e.x - P().x) * dir > 0 &&
                  Math.abs(e.x - P().x) < 230 &&
                  Math.abs(e.y - P().y) < 60,
              );
            if (near) steer(P().facing === dir ? 0 : dir);
            else steer(dir);
          }
          return (P().x - x * T - 16) * dir >= -4;
        },
        20000,
        `advancing to ${x}`,
      );
      steer(0);
      until(grounded, 2000);
    },
    /** Chapter 8: run, jump and lunge east by looking a little way ahead. */
    train(x: number, clues: number[]) {
      const level = S().level;
      const wall = (px: number, py: number) =>
        S()
          .groups.breakables.getChildren()
          .some((k: any) => k.body?.enable && Math.abs(k.x - px) < 17 && Math.abs(k.y - py) < 17);
      let hold = 0;
      auto = true;
      until(
        () => {
          const p = P();
          const g = S().gantry;
          const feet = p.body.bottom;
          steer(1);
          wantSense =
            clues.some((c) => Math.abs((c + 0.5) * T - p.x) < 130) && p.x < (clues.at(-1)! + 3) * T;
          if (hold > 0 && (hold -= DT) <= 0) press('Space', false);
          const jump = (ms: number) => {
            press('Space', false);
            press('Space', true);
            hold = ms;
          };
          if (wall(p.x + 40, p.y) || wall(p.x + 62, p.y)) {
            if (p.dashCooldown <= 0) tapQueued('ShiftLeft');
            return false;
          }
          if (grounded()) {
            const gap = !level.isGroundAt(p.x + 22, feet + 6);
            const step =
              level.isSolidAt(p.x + 34, feet - 12) || level.isSolidAt(p.x + 34, feet - 40);
            const foe = S()
              .groups.enemies.getChildren()
              .some(
                (e: any) => e.alive && e.x - p.x > 0 && e.x - p.x < 62 && Math.abs(e.y - p.y) < 40,
              );
            const shot = S()
              .groups.projectiles.getChildren()
              .some((q: any) => q.x - p.x > 0 && q.x - p.x < 95);
            const steel = g.live && g.sprite.x - p.x > 0 && g.sprite.x - p.x < 175;
            if (gap || step || foe || shot || steel) jump(420);
          } else if (p.body.velocity.y > 40) {
            const over =
              feet > 10.2 * T &&
              (!level.isGroundAt(p.x + 12, 12 * T + 6) || !level.isGroundAt(p.x + 34, 12 * T + 6));
            const steel = g.live && Math.abs(g.sprite.x - p.x) < 130 && g.sprite.x > p.x;
            if ((over || steel) && p.airJumps > 0) jump(300);
            else if (over && p.dashCharges > 0 && p.dashCooldown <= 0) tapQueued('ShiftLeft');
          }
          return p.x >= x * T;
        },
        90000,
        'riding the train',
      );
      wantSense = false;
      auto = false;
      press('Space', false);
      steer(0);
      until(grounded, 2000);
    },
    warden() {
      bot.boss(({ boss: k, p, steer: go, tapQueued: key, jump }) => {
        const d = k.x - p.x;
        const ready = p.dashCooldown <= 0 && p.dashCharges > 0 && !p.isDashing;
        if (k.mode === 'daze') {
          go(Math.sign(d));
          if (Math.abs(d) < 95 && ready) key('ShiftLeft');
          else if (Math.abs(d) > 40 && Math.abs(d) < 400 && clock - lastThrow > 380) {
            lastThrow = clock;
            key('KeyJ');
          }
        } else if (k.mode === 'charge' && Math.abs(d) < 120 && ready) {
          go(Math.sign(d));
          key('ShiftLeft');
        } else if (bot.dodge()) return;
        else if (Math.abs(d) < 150) {
          go(-Math.sign(d));
          if ((p.body.blocked.left || p.body.blocked.right) && Math.abs(d) < 100) {
            go(Math.sign(d));
            if (ready) key('ShiftLeft');
            else jump();
          }
        } else go(0);
      });
    },
    encore() {
      bot.boss(({ boss: k, p, steer: go, tapQueued: key }) => {
        wantSense = p.sensing ? p.senseEnergy > 3 : p.senseEnergy > 45;
        if (bot.dodge()) return;
        const d = k.x - p.x;
        if (!p.sensing) {
          go(0);
          return;
        }
        if (Math.abs(d) > 330) go(Math.sign(d));
        else if (p.facing !== Math.sign(d)) go(Math.sign(d));
        else {
          go(0);
          if (clock - lastThrow > 380) {
            lastThrow = clock;
            key('KeyJ');
          }
        }
      });
      wantSense = false;
    },
    /** Chapter 10: break three resonators, then strike, three times over. */
    conductor() {
      bot.go(60);
      const spots: Array<[number, number, number]> = [
        [63, 59.6, 1],
        [83, 79.4, 1],
        [73, 70.2, 1],
      ];
      const boss = S()
        .groups.enemies.getChildren()
        .find((e: any) => e.title);
      const calm = (fn: () => boolean, ms: number) => {
        for (let t = 0; t < ms; t += DT) {
          if (!boss.alive || fn()) return true;
          if (hop > 0) hop--;
          else press('Space', false);
          if (hop <= 0) bot.dodge();
          frame();
        }
        return false;
      };
      const reach = (x: number) =>
        calm(() => {
          const p = P();
          if (Math.abs((x + 0.5) * T - p.x) < 8) {
            steer(0);
            return true;
          }
          if (!p.isDashing) toward(x, 7);
          return false;
        }, 5000);
      until(() => boss.awake, 6000, 'waking the Conductor');
      for (let guard = 0; boss.alive && guard < 60; guard++) {
        const left = S()
          .groups.resonators.getChildren()
          .filter((r: any) => r.intact);
        if (left.length === 0) {
          calm(() => boss.down || left.length > 0, 1500);
          for (let t = 0; t < 6200 && boss.alive && boss.down; t += DT) {
            const p = P();
            const d = boss.x - p.x;
            steer(Math.sign(d));
            if (
              Math.abs(d) < 90 &&
              Math.abs(boss.y - p.y) < 70 &&
              p.dashCooldown <= 0 &&
              !p.isDashing
            )
              tapQueued('ShiftLeft');
            else if (Math.abs(d) > 30 && clock - lastThrow > 380) {
              lastThrow = clock;
              tapQueued('KeyJ');
            }
            frame();
          }
          steer(0);
          continue;
        }
        const spot = spots.find(([c]) => left.some((r: any) => Math.abs(r.x / T - 0.5 - c) < 1))!;
        const high = spot[0] === 73;
        if (high && P().body.bottom / T > 14.5) {
          if (P().body.bottom / T > 17) {
            reach(66);
            try {
              bot.hop(64, { dbl: true });
            } catch {
              continue;
            }
            if (P().body.bottom / T > 17) continue;
          }
          reach(64.6);
          try {
            bot.hop(71, { dbl: true });
          } catch {
            continue;
          }
          if (P().body.bottom / T > 14.5) continue;
        }
        reach(spot[1]);
        if (P().facing !== spot[2]) bot.face(spot[2]);
        const shots = left.length;
        for (let n = 0; n < 3 && boss.alive; n++) {
          calm(() => clock - lastThrow > 380, 800);
          lastThrow = clock;
          tap('KeyJ');
          calm(
            () =>
              S()
                .groups.resonators.getChildren()
                .filter((r: any) => r.intact).length < shots,
            800,
          );
          if (
            S()
              .groups.resonators.getChildren()
              .filter((r: any) => r.intact).length < shots
          )
            break;
        }
      }
      if (boss.alive) throw new Error('the Conductor was never beaten');
      press('Space', false);
      steer(0);
    },
    begin() {
      steps = 0;
      started = clock;
      minLives = 9;
      auto = false;
      wantSense = false;
      void started;
    },
    draw() {
      game.renderer.preRender();
      game.scene.render(game.renderer);
      game.renderer.postRender();
    },
    state() {
      const s = S();
      return {
        where: where(),
        clock,
        minLives,
        steps,
        level: s.levelDef?.id,
        seconds: +(s.clock / 1000).toFixed(1),
      };
    },
    raw,
    /** Hand the clock back, so the game runs by itself again. */
    release() {
      Date.now = systemNow;
      game.loop.start(game.loop.callback);
    },
  };
  w.bot = bot;
}

export type BotScript = (page: Page) => Promise<void>;
