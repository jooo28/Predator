import { Sketch } from '@/levels/builder';

/** 6. Meridian Tower: lifts, beams and a long way down. */
export const ch06 = new Sketch(40, 70)
  .fill(0, 1, 0, 69)
  .fill(38, 39, 0, 69)
  .floor(2, 37, 66)
  .add('platform.moving', 10, 64.5, { dy: -8.5, speed: 75 })
  .say(3, 'The Predator', 'The service lift. It does not stop for anyone, so be quick.', {
    top: 60,
  })
  // Storey one.
  .fill(14, 37, 57, 57)
  .fill(2, 31, 51, 51)
  .add('laser', 20, 52, { len: 5, onMs: 1200, offMs: 1700 })
  .add('laser', 27, 52, { len: 5, onMs: 1200, offMs: 1700, phase: 1300 })
  .coins(55, 22, 23, 24)
  .add('anchor', 34, 48)
  // Storey two.
  .add('checkpoint', 28, 50)
  .add('fragment', 18, 48)
  .add('enemy.sentry', 11, 50)
  .ledge(2, 5, 48)
  .fill(7, 37, 44, 44)
  .coins(46, 3, 4)
  // Storey three: the architect's file.
  .add('enemy.walker', 13, 43, { range: 3 })
  .add('console', 21, 43, { id: 'ledger', puzzle: 'architect', label: 'Open the architect’s file' })
  .fill(2, 32, 38, 38)
  .add('gate', 28, 43, { h: 5, on: 'ledger' })
  .add('platform.moving', 35, 42.5, { dy: -6, speed: 65 })
  // Storey four.
  .add('checkpoint', 30, 37)
  .add('laser', 25, 33, { len: 5, onMs: 1100, offMs: 1500 })
  .add('laser', 19, 33, { len: 5, onMs: 1100, offMs: 1500, phase: 900 })
  .add('laser', 13, 33, { len: 5, onMs: 1100, offMs: 1500, phase: 1800 })
  .add('fragment', 10, 35)
  .fill(8, 37, 32, 32)
  .ledge(2, 6, 35)
  .add('checkpoint', 11, 31)
  // The crown: nothing underneath.
  .add('anchor', 17, 25)
  .ledge(21, 25, 26)
  .add('anchor', 30, 20)
  .ledge(33, 37, 22)
  .add('enemy.bug', 26, 22, { range: 2.5 })
  .add('fragment', 36, 18)
  .echo(26, 30, 19)
  .echo(20, 23, 16)
  .coins(18, 27, 28, 29)
  .say(33, 'The Predator', 'There were window ledges here once. Listen for them.', { bottom: 23 })
  .fill(4, 17, 13, 14)
  .add('goal', 7, 12)
  .build({
    id: 'ch06',
    name: 'The Meridian Secret',
    theme: 'tower',
    parTime: 125,
    playerStart: { x: 4, y: 65 },
    hint: 'Climb the tower and identify the architect',
  });

/** 7. Coldwater: cell block by cell block, then the Warden. */
export const ch07 = new Sketch(146)
  .floor(0, 47)
  .floor(54, 145)
  .fill(48, 53, 16, 16)
  .fill(48, 53, 15, 15, '^')
  .add('npc.keeper', 4, 13, {
    name: 'Teague',
    lines: ['Three on the first landing. They keep the keys on them.', 'I was never here.'],
  })
  .add('enemy.walker', 14, 13, { range: 3, squad: 'a' })
  .add('enemy.walker', 20, 13, { range: 3, squad: 'a' })
  .add('enemy.guard', 26, 13, { range: 2, squad: 'a' })
  .ledge(13, 18, 11)
  .ledge(20, 25, 8)
  .coins(10, 14, 15, 16)
  .add('fragment', 23, 6)
  .shutter(31, 14, 4, 'clear:a')
  .add('checkpoint', 34, 13)
  // Cell nine.
  .fill(37, 43, 10, 10)
  .fill(37, 37, 11, 13, 'B')
  .fill(43, 43, 11, 13, 'B')
  .add('fragment', 40, 12)
  .ledge(50, 51, 13)
  .coins(11, 49, 50, 51, 52)
  .add('enemy.sentry', 66, 13, { squad: 'b' })
  .add('enemy.bug', 60, 9, { range: 3, squad: 'b' })
  .add('enemy.walker', 62, 13, { range: 3, squad: 'b' })
  .add('enemy.sentry', 69, 9, { squad: 'b' })
  .ledge(67, 71, 10)
  .shutter(74, 14, 4, 'clear:b')
  .add('checkpoint', 77, 13)
  .add('laser', 82, 8, { len: 6, onMs: 1100, offMs: 1300 })
  .add('laser', 87, 8, { len: 6, onMs: 1100, offMs: 1300, phase: 800 })
  .add('laser', 92, 8, { len: 6, onMs: 1100, offMs: 1300, phase: 1600 })
  .fill(80, 94, 7, 7)
  .echo(76, 78, 10)
  .add('fragment', 86, 5)
  .coins(5, 82, 84, 88, 90)
  .add('checkpoint', 98, 13)
  .say(97, 'Warden Krail', 'Visiting hours are over.')
  .add('boss.warden', 122, 13, { left: 103, right: 129 })
  .fill(102, 102, 0, 9)
  .shutter(130, 14, 4, 'boss')
  .add('goal', 139, 13)
  .build({
    id: 'ch07',
    name: 'Coldwater',
    theme: 'prison',
    parTime: 150,
    playerStart: { x: 2, y: 13 },
    hint: 'Break through the blocks and defeat Warden Krail',
  });

/** 8. The Last Train: always forward. The tunnel is closing. */
export const ch08 = (() => {
  const s = new Sketch(232, 17);
  const cars: Array<[number, number]> = [
    [0, 21],
    [24, 42],
    [45, 62],
    [66, 84],
    [88, 105],
    [109, 127],
    [131, 147],
    [152, 170],
    [174, 192],
    [196, 231],
  ];
  for (const [a, b] of cars) s.fill(a, b, 12, 13);
  return s
    .add('gantry', 0, 11, { every: 5200 })
    .say(3, 'Odile', 'Signal ahead! When it flashes red, jump.')
    .fill(16, 17, 11, 11)
    .coins(8, 22, 23)
    .add('enemy.walker', 34, 11, { range: 3 })
    .fill(38, 38, 8, 11, 'B')
    .fill(38, 38, 4, 7)
    .add('fragment', 43.5, 9)
    .add('checkpoint', 54, 11)
    .fill(58, 59, 10, 11)
    .coins(8, 63, 64, 65)
    .add('enemy.sentry', 77, 11)
    .ledge(70, 74, 9)
    .coins(9, 85, 86, 87)
    .fill(96, 97, 10, 11)
    .fill(98, 99, 9, 11)
    .add('fragment', 98, 7)
    .add('checkpoint', 112, 11)
    .say(110, 'Odile', 'Half way. The gaps get wider from here.')
    .add('enemy.bug', 119, 8, { range: 3 })
    .fill(124, 124, 8, 11, 'B')
    .fill(124, 124, 4, 7)
    .coins(8, 128, 129, 130)
    .add('enemy.walker', 140, 11, { range: 3 })
    .coins(8, 148, 149, 150, 151)
    .add('checkpoint', 155, 11)
    .fill(162, 163, 10, 11)
    .add('enemy.sentry', 168, 11)
    .add('fragment', 172, 8)
    .fill(182, 182, 8, 11, 'B')
    .fill(182, 182, 4, 7)
    .fill(187, 187, 8, 11, 'B')
    .fill(187, 187, 4, 7)
    .add('checkpoint', 204, 11)
    .say(203, 'Odile', 'It has stopped. You are clear. The reels are in the engine.')
    .add('console', 213, 11, { id: 'spliced', puzzle: 'timeline', label: 'Splice the master reel' })
    .add('goal', 225, 11, {
      needs: 'spliced',
      locked: 'Not without the truth. Splice the master reel first.',
    })
    .build({
      id: 'ch08',
      name: 'The Last Train',
      theme: 'train',
      parTime: 75,
      chaser: { kind: 'collapse', start: -14, end: 197, speed: 165 },
      playerStart: { x: 3, y: 11 },
      hint: 'Outrun the collapse and reach the engine',
    });
})();

/** 9. The Orpheum: do not trust the scenery. */
export const ch09 = new Sketch(142)
  .floor(0, 14)
  .fill(15, 20, 14, 16, 'P')
  .floor(21, 44)
  .floor(59, 80)
  .floor(92, 141)
  .say(5, 'Mister Encore', 'Do come down to the front! The floor is perfectly sound.')
  .coins(9, 16, 17, 18, 19)
  .add('enemy.walker', 25, 13, { range: 1 })
  // A dead end that is not.
  .fill(28, 33, 0, 9)
  .fill(28, 33, 10, 13, 'P')
  .say(26, 'Mister Encore', 'Oh dear, a wall. I suppose that is the end of the show.')
  .add('fragment', 31, 12)
  .add('checkpoint', 40, 13)
  .say(41, 'The Predator', 'There is a gallery across that gap. I can hear it.')
  .echo(46, 49, 13)
  .echo(52, 55, 11)
  .coins(10, 53, 54)
  .add('enemy.bug', 51, 7, { range: 3 })
  .ledge(61, 65, 11)
  .ledge(67, 72, 8)
  .add('fragment', 70, 6)
  .add('enemy.walker', 68, 13, { range: 4 })
  .add('enemy.sentry', 77, 13)
  .add('checkpoint', 61, 13)
  .add('anchor', 85.5, 7)
  // The balcony everyone jumps for. It is painted on.
  .fill(87, 89, 11, 11, 'P')
  .say(74, 'Mister Encore', 'Swing for the balcony! Everyone does. Once.')
  .add('checkpoint', 95, 13)
  .echo(96, 98, 10)
  .echo(92, 94, 7)
  .add('fragment', 93, 5)
  .say(94, 'Mister Encore', 'And now, the star of our evening. All three of him!')
  .add('boss.encore', 116, 13, { left: 101, right: 128 })
  .fill(100, 100, 0, 9)
  .shutter(129, 14, 4, 'boss')
  .add('goal', 136, 13)
  .build({
    id: 'ch09',
    name: 'The Encore',
    theme: 'theatre',
    parTime: 135,
    playerStart: { x: 2, y: 13 },
    hint: 'See through the show and silence Mister Encore',
  });

/** 10. The Belfry: everything at once, then the Conductor. */
export const ch10 = new Sketch(106, 48)
  .floor(0, 16, 44)
  .say(4, 'Odile', 'Eleven minutes to midnight. Go.', { top: 40 })
  .ledge(18, 22, 41)
  .coins(39, 19, 20, 21)
  .add('platform.moving', 26, 41, { dy: -7, speed: 72 })
  .fill(29, 45, 35, 36)
  .add('checkpoint', 31, 34)
  .add('laser', 35, 29, { len: 6, onMs: 1200, offMs: 1400 })
  .add('laser', 40, 29, { len: 6, onMs: 1200, offMs: 1400, phase: 900 })
  .add('fragment', 43, 32)
  .add('anchor', 48, 28)
  .ledge(51, 56, 30)
  .add('enemy.sentry', 55, 29)
  .echo(45, 48, 26)
  .echo(39, 42, 23)
  .coins(22, 40, 41)
  .say(50, 'The Conductor', 'You used to race me up these. I always let you win.', { bottom: 31 })
  .fill(27, 36, 21, 22)
  .add('checkpoint', 34, 20)
  .add('fragment', 28, 19)
  .add('enemy.bug', 31, 15, { range: 3 })
  .add('anchor', 41, 14)
  .fill(45, 105, 20, 22)
  .add('checkpoint', 49, 19)
  .add('fragment', 55, 16)
  .say(53, 'The Conductor', 'Listen to it, Wren. A whole city, almost in tune.', { bottom: 21 })
  .fill(58, 58, 0, 14)
  .add('resonator', 63, 12)
  .add('resonator', 73, 7)
  .add('resonator', 83, 12)
  .ledge(61, 65, 16)
  .ledge(70, 76, 14)
  .ledge(81, 85, 16)
  .add('boss.conductor', 73, 19, { left: 59, right: 88 })
  .shutter(89, 20, 4, 'boss')
  .add('console', 95, 19, { id: 'broadcast', puzzle: 'broadcast', label: 'Set the Great Bell' })
  .add('goal', 101, 19, { needs: 'broadcast', locked: 'The bell is still waiting for its reel.' })
  .build({
    id: 'ch10',
    name: 'Echoes of Graven',
    theme: 'belfry',
    parTime: 200,
    playerStart: { x: 2, y: 43 },
    hint: 'Stop the Conductor before the bell tolls',
  });
