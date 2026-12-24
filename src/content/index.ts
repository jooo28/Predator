import { registerEntity } from '@/core/Registry';
import { TEX } from '@/core/textures';
import { Conductor, Encore, Resonator, Warden, type BossOptions } from '@/entities/bosses';
import { Checkpoint } from '@/entities/Checkpoint';
import { Clue } from '@/entities/Clue';
import { Coin } from '@/entities/Coin';
import { Anchor, Console, Gate, Laser, Lever, Searchlight, Shade } from '@/entities/devices';
import { Drone } from '@/entities/enemies/Drone';
import { Guard } from '@/entities/enemies/Guard';
import { Turret } from '@/entities/enemies/Turret';
import { Walker } from '@/entities/enemies/Walker';
import { Goal } from '@/entities/Goal';
import { MovingPlatform } from '@/entities/MovingPlatform';
import { Npc } from '@/entities/Npc';
import type { Enemy } from '@/entities/Enemy';
import type { SpawnSpec } from '@/types';

/**
 * Every object in a level is created by a factory registered below. To add one:
 * write the class, register it here, use its name as `type` in a level.
 */

const T = 32;
const num = (value: unknown, fallback: number) => (value === undefined ? fallback : Number(value));
const list = (value: unknown): string[] =>
  typeof value === 'string' && value ? value.split('+') : [];
const index = (spec: SpawnSpec) =>
  typeof spec.spawnIndex === 'number' ? spec.spawnIndex : undefined;

function inSquad<E extends Enemy>(enemy: E, spec: SpawnSpec): E {
  if (typeof spec.squad === 'string') enemy.squad = spec.squad;
  return enemy;
}

/* ------------------------------------------------------------- pickups */
registerEntity('coin', (scene, s) => new Coin(scene, s.x, s.y, index(s)));
registerEntity('fragment', (scene, s) => new Clue(scene, s.x, s.y, num(s.order, 0), index(s)));
registerEntity('checkpoint', (scene, s) => new Checkpoint(scene, s.x, s.y));
registerEntity(
  'goal',
  (scene, s) =>
    new Goal(scene, s.x, s.y, list(s.needs), typeof s.locked === 'string' ? s.locked : ''),
);

/* ------------------------------------------------------------- devices */
registerEntity(
  'platform.moving',
  (scene, s) =>
    new MovingPlatform(scene, s.x, s.y, {
      dx: num(s.dx, 0),
      dy: num(s.dy, 0),
      speed: num(s.speed, 80),
    }),
);
registerEntity('anchor', (scene, s) => new Anchor(scene, s.x, s.y));
registerEntity('lever', (scene, s) => new Lever(scene, s.x, s.y, String(s.id), num(s.hold, 0)));
registerEntity(
  'console',
  (scene, s) =>
    new Console(
      scene,
      s.x,
      s.y,
      String(s.id),
      String(s.puzzle),
      String(s.label ?? 'Use the machine'),
    ),
);
registerEntity('gate', (scene, s) => new Gate(scene, s.x, s.y + T / 2, num(s.h, 3), list(s.on)));
registerEntity(
  'laser',
  (scene, s) =>
    new Laser(scene, s.x, s.y, {
      len: num(s.len, 3),
      vertical: s.dir !== 'h',
      on: num(s.onMs, 1300),
      off: num(s.offMs, 1500),
      phase: num(s.phase, 0),
      disabledBy: typeof s.off === 'string' ? s.off : undefined,
    }),
);
registerEntity(
  'searchlight',
  (scene, s) =>
    new Searchlight(
      scene,
      s.x,
      s.y,
      {
        sweep: num(s.sweep, 0.6),
        period: num(s.period, 5200),
        phase: num(s.phase, 0),
        len: num(s.len, 11),
      },
      index(s),
    ),
);
registerEntity('shade', (scene, s) => new Shade(scene, s.x - T / 2, s.y + T / 2, num(s.w, 3)));

/* ------------------------------------------------------------- enemies */
registerEntity('enemy.walker', (scene, s) =>
  inSquad(
    new Walker(scene, s.x, s.y, index(s), s.range === undefined ? undefined : Number(s.range)),
    s,
  ),
);
registerEntity('enemy.guard', (scene, s) =>
  inSquad(new Guard(scene, s.x, s.y, index(s), num(s.range, 4)), s),
);
registerEntity('enemy.bug', (scene, s) =>
  inSquad(new Drone(scene, s.x, s.y, num(s.range, 3.5), index(s)), s),
);
registerEntity('enemy.sentry', (scene, s) => inSquad(new Turret(scene, s.x, s.y, index(s)), s));

const arena = (s: SpawnSpec): BossOptions => ({
  spawnIndex: index(s),
  left: num(s.left, 0) * T,
  right: num(s.right, 0) * T,
  floor: s.y + T / 2,
});
registerEntity('boss.warden', (scene, s) => new Warden(scene, s.x, s.y, arena(s)));
registerEntity('boss.encore', (scene, s) => new Encore(scene, s.x, s.y, arena(s)));
registerEntity('boss.conductor', (scene, s) => new Conductor(scene, s.x, s.y, arena(s)));
registerEntity('resonator', (scene, s) => new Resonator(scene, s.x, s.y));

/* -------------------------------------------------------------- people */
const talker =
  (name: string, texture: string) =>
  (scene: Parameters<Parameters<typeof registerEntity>[1]>[0], s: SpawnSpec) =>
    new Npc(scene, s.x, s.y, {
      name: String(s.name ?? name),
      lines: Array.isArray(s.lines) ? s.lines.map(String) : [],
      texture,
    });
registerEntity('npc.keeper', talker('Stranger', TEX.npc));
registerEntity('npc.oracle', talker('Odile', TEX.radio));
