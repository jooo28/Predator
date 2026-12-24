import { Sketch } from '@/levels/builder';

/** 1. Radio Hill: a rooftop run that teaches every tool once. */
export const ch01 = new Sketch(122)
  .floor(0, 15)
  .floor(19, 31, 13)
  .floor(38, 52)
  .floor(62, 122, 12)
  .fill(8, 9, 12, 13)
  .fill(26, 27, 11, 12)
  // Water-tank house: the only way on is through the boards.
  .fill(43, 45, 0, 9)
  .fill(44, 44, 10, 13, 'B')
  // Station approach climbs to the transmitter roof.
  .fill(90, 94, 9, 11)
  .fill(98, 121, 6, 11)
  .add('npc.oracle', 4, 13, {
    lines: ['Are you on the roof? Good.', 'Station Nine is the mast to the east. Mind the gaps.'],
  })
  .coins(10, 16, 17, 18)
  .coins(9, 26, 27)
  .add('fragment', 23, 9)
  .say(12, 'Odile', 'Jump. Hold it for height, and press again in the air for a second one.')
  .say(20, 'Odile', 'That shimmer is an echo. Turn on your echo sense and it will come clear.')
  .say(28, 'Odile', 'That is a long gap. Two jumps, or a jump and a lunge.')
  .coins(9, 33, 34, 35, 36)
  .add('checkpoint', 40, 13)
  .say(39, 'Odile', 'Boarded up. Lunge straight through it.')
  .add('fragment', 49, 11)
  .say(48, 'Odile', 'There is a ring on the mast. Grapple when it lights up.')
  .add('anchor', 56.5, 7)
  .coins(6, 58, 59, 60)
  .add('enemy.walker', 69, 11, { range: 3 })
  .say(63, 'Odile', 'You have company. Lunge, land on him, or throw a quill.')
  .add('checkpoint', 75, 11)
  .shutter(83, 12, 4, 'relay')
  .add('lever', 81, 7, { id: 'relay' })
  .say(76, 'Odile', 'The shutter runs off that relay above it. Hit it with a quill.')
  .add('enemy.bug', 88, 7, { range: 2.5 })
  .coins(7, 91, 92, 93)
  .add('fragment', 100, 4)
  .add('console', 106, 5, { id: 'tuned', puzzle: 'transmitter', label: 'Tune the transmitter' })
  .say(99, 'Odile', 'That is the transmitter. Tune it, and let us hear what is underneath.')
  .shutter(110, 6, 4, 'tuned')
  .add('goal', 116, 5)
  .build({
    id: 'ch01',
    name: 'The Signal',
    theme: 'rooftops',
    parTime: 95,
    playerStart: { x: 2, y: 13 },
    hint: 'Reach the Station Nine transmitter',
  });

/** 2. Tanner's Row: a crime scene. Nothing opens until the evidence is whole. */
export const ch02 = new Sketch(114)
  .floor(0, 28)
  .floor(33, 113)
  .ledge(7, 12, 11)
  .ledge(14, 18, 8)
  .ledge(20, 27, 5)
  .add('npc.keeper', 4, 13, {
    name: 'Teague',
    lines: [
      'Her room is the boarded one, past the gap.',
      'Whoever they are, they went up as well as out.',
    ],
  })
  .coins(10, 9, 10)
  .coins(7, 15, 16, 17)
  .add('enemy.walker', 17, 13, { range: 4 })
  .add('fragment', 24, 3)
  .add('checkpoint', 35, 13)
  // Ida's room.
  .fill(40, 50, 10, 10)
  .fill(40, 40, 11, 13, 'B')
  .fill(50, 50, 11, 13, 'B')
  .say(37, 'The Predator', 'Bolted from inside. The door is one lunge thick.')
  .add('fragment', 45, 12)
  .coins(12, 43, 47)
  .add('enemy.walker', 56, 13, { range: 3, squad: 'lane' })
  .add('enemy.walker', 62, 13, { range: 3, squad: 'lane' })
  .add('enemy.bug', 59, 9, { range: 4, squad: 'lane' })
  .ledge(55, 62, 10)
  .coins(9, 57, 58, 59, 60)
  .shutter(68, 14, 4, 'clear:lane')
  .say(
    52,
    'Teague',
    'Those are the men I mentioned. They will not open that shutter while they are standing.',
  )
  .add('checkpoint', 71, 13)
  .echo(74, 77, 11)
  .echo(80, 83, 8)
  .echo(86, 89, 5)
  .say(72, 'The Predator', 'There was a fire escape here. The wall still remembers it.')
  .coins(10, 75, 76)
  .coins(7, 81, 82)
  .add('fragment', 87, 3)
  .shutter(94, 14, 4, 'evidence')
  .say(91, 'The Predator', 'This door wants the whole story: all three echoes.', { top: 9 })
  .add('console', 99, 13, { id: 'solved', puzzle: 'lockedRoom', label: 'Work out what happened' })
  .add('goal', 108, 13, {
    needs: 'solved',
    locked: 'You have the evidence. Work out what it means first.',
  })
  .build({
    id: 'ch02',
    name: 'Tanner’s Row',
    theme: 'row',
    parTime: 130,
    playerStart: { x: 2, y: 13 },
    hint: 'Find three echoes and solve the locked room',
  });

/** 3. The Salt Docks: stealth among lamps, lanterns and stacked freight. */
export const ch03 = new Sketch(142)
  .floor(0, 35)
  .floor(44, 100)
  .floor(111, 141)
  .add('npc.oracle', 3, 13, {
    lines: [
      'Dark patches are your friends. Stand in one and no lamp will find you.',
      'And lamps are only glass, dear. Quills are not.',
    ],
  })
  .add('shade', 9, 13, { w: 4 })
  .add('searchlight', 18, 2, { sweep: 0.55, period: 6400, len: 13 })
  .fill(20, 22, 12, 13)
  .add('shade', 23, 13, { w: 4 })
  .coins(9, 20, 21, 22)
  .add('fragment', 21, 7)
  .add('searchlight', 32, 2, { sweep: 0.5, period: 5600, phase: 1500, len: 13 })
  .add('platform.moving', 37.5, 13, { dx: 4, speed: 70 })
  .add('checkpoint', 46, 13)
  .add('enemy.guard', 54, 13, { range: 4 })
  .add('shade', 60, 13, { w: 4 })
  .add('enemy.guard', 68, 13, { range: 3 })
  .say(48, 'Odile', 'Lanterns only point forward. Wait for the turn, then lunge from behind.')
  .ledge(52, 57, 10)
  .ledge(60, 65, 8)
  .coins(7, 61, 62, 63, 64)
  .add('fragment', 63, 5)
  .shutter(76, 14, 4, 'pier')
  .add('lever', 73, 9, { id: 'pier' })
  .add('checkpoint', 79, 13)
  .add('lever', 82, 12, { id: 'timer', hold: 6500 })
  .add('searchlight', 88, 2, { sweep: 0.42, period: 5200, len: 13 })
  .add('shade', 90, 13, { w: 3 })
  .shutter(96, 14, 4, 'timer')
  .say(80, 'Odile', 'That relay is on a spring. The shutter will not stay up for long.')
  .add('anchor', 105.5, 7)
  .coins(6, 107, 108, 109)
  .add('checkpoint', 113, 13)
  .add('enemy.guard', 120, 13, { range: 4 })
  .add('searchlight', 127, 2, { sweep: 0.5, period: 5000, len: 13 })
  .add('shade', 125, 13, { w: 3 })
  // The salt cargo.
  .fill(130, 134, 10, 10)
  .fill(130, 130, 11, 13, 'B')
  .fill(134, 134, 11, 13, 'B')
  .add('fragment', 132, 12)
  .add('goal', 138, 13)
  .build({
    id: 'ch03',
    name: 'The Salt Docks',
    theme: 'docks',
    parTime: 125,
    playerStart: { x: 2, y: 13 },
    hint: 'Cross Pier Six unseen and open the cargo',
  });

/** 4. St. Orrin's: two wards, one above the other, in the dark. */
export const ch04 = new Sketch(130)
  .fill(0, 129, 0, 1)
  .floor(0, 129)
  .fill(6, 43, 7, 7)
  .fill(48, 90, 7, 7)
  .fill(96, 129, 2, 8)
  .add('npc.oracle', 3, 13, {
    lines: ['No lights at all. Your echo sense will show you more than your eyes.'],
  })
  .add('laser', 13, 8, { len: 6, onMs: 1300, offMs: 1700 })
  .add('laser', 21, 8, { len: 6, onMs: 1300, offMs: 1700, phase: 900 })
  .coins(12, 16, 17, 18)
  .add('laser', 30, 8, { len: 6, onMs: 1500, offMs: 1500, phase: 400 })
  .add('enemy.walker', 36, 13, { range: 3 })
  .say(10, 'Odile', 'Beams. Watch the rhythm, or lunge clean through.')
  .add('checkpoint', 42, 13)
  .fill(46, 46, 13, 13, 'S')
  .say(41, 'Odile', 'A steam vent. It should put you on the upper ward. Records are to the left.', {
    top: 8,
  })
  .add('fragment', 30, 5)
  .add('enemy.bug', 24, 4, { range: 4 })
  .add('console', 11, 6, { id: 'records', puzzle: 'toneLock', label: 'Listen to the tone lock' })
  .coins(5, 16, 17, 18, 19)
  // The live beam that fences off the lower east ward.
  .add('laser', 53, 8, { len: 6, offMs: 0, off: 'power' })
  .add('checkpoint', 53, 6)
  .add('laser', 62, 2, { len: 5, onMs: 1200, offMs: 1500 })
  .add('laser', 69, 2, { len: 5, onMs: 1200, offMs: 1500, phase: 700 })
  .add('enemy.sentry', 80, 6)
  .add('lever', 87, 5.6, { id: 'power' })
  .say(56, 'The Predator', 'The relay for the beams must be at this end.', { bottom: 7 })
  .add('fragment', 70, 11)
  .add('enemy.walker', 76, 13, { range: 4 })
  .shutter(97, 14, 5, 'records+power', 9)
  .say(92, 'The Predator', 'This one needs the relay and the tone lock both.', { top: 8 })
  .add('checkpoint', 100, 13)
  .fill(107, 107, 9, 13, 'B')
  .add('enemy.sentry', 114, 13)
  .add('fragment', 110, 11)
  .add('laser', 118, 9, { len: 5, onMs: 1100, offMs: 1500 })
  .add('goal', 125, 13)
  .build({
    id: 'ch04',
    name: 'The Orrin Files',
    theme: 'sanatorium',
    parTime: 130,
    darkness: 0.86,
    playerStart: { x: 1, y: 13 },
    hint: 'Open the records room and cut the beams',
  });

/** 5. The Undercroft: a climb, with the harbour coming up behind. */
export const ch05 = new Sketch(44, 64)
  .fill(0, 1, 0, 63)
  .fill(42, 43, 0, 63)
  .floor(2, 41, 61)
  .say(3, 'Odile', 'It is rising. Up, Wren. Up!', { top: 57 })
  .ledge(9, 17, 57)
  .ledge(20, 28, 53)
  .ledge(31, 38, 49)
  .coins(56, 12, 14)
  .coins(52, 23, 25)
  .add('fragment', 36, 47)
  .add('anchor', 25, 43)
  .fill(8, 21, 45, 46)
  .add('checkpoint', 11, 44)
  .ledge(22, 28, 41)
  .ledge(31, 38, 38)
  .add('enemy.bug', 25, 37, { range: 3 })
  // The brick gallery: boards on the way through.
  .fill(2, 32, 35, 35)
  .fill(10, 41, 29, 29)
  .fill(20, 20, 30, 34, 'B')
  .coins(33, 26, 24, 22)
  .add('fragment', 15, 33)
  .fill(5, 5, 34, 34, 'S')
  .add('checkpoint', 15, 28)
  .add('anchor', 23, 22)
  .ledge(27, 32, 24)
  .add('anchor', 37, 17)
  .ledge(38, 41, 20)
  .coins(20, 28, 29, 30)
  .ledge(29, 34, 17)
  .ledge(38, 41, 14)
  .add('fragment', 40, 12)
  .ledge(20, 25, 14)
  .add('enemy.bug', 22, 9, { range: 3 })
  .fill(2, 17, 12, 13)
  .fill(2, 41, 0, 3)
  .add('goal', 5, 11)
  .build({
    id: 'ch05',
    name: 'The Undercroft',
    theme: 'undercroft',
    parTime: 70,
    darkness: 0.5,
    chaser: { kind: 'water', start: 67, end: 18, speed: 27 },
    playerStart: { x: 4, y: 60 },
    hint: 'Climb out ahead of the flood',
  });
