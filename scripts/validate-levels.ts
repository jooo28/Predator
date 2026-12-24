import { hasEntityType, LEVEL_OBJECT_TYPES } from './entity-types';
import { CAMPAIGN } from '../src/levels/worlds';
import { CHAPTERS } from '../src/story/story';
import { PUZZLES } from '../src/story/puzzles';
import { checkPlayability, validateLevel } from '../src/utils/validateLevel';

/**
 * Level validator: `npm run validate`.
 *
 * Checks structure, that every object type exists, that every gate can be
 * opened by something in its own level, and that the script covers each chapter.
 */
let errorCount = 0;
let warningCount = 0;
const ids = new Set<string>();

for (const level of CAMPAIGN) {
  const { errors, warnings } = validateLevel(level, level.id);
  errors.push(...checkPlayability(level).map((p) => `${level.id}: ${p}`));
  if (ids.has(level.id)) errors.push(`${level.id}: duplicate level id`);
  ids.add(level.id);

  const objects = level.objects ?? [];
  const signals = new Set(['evidence', 'boss']);
  for (const o of objects) {
    if (!hasEntityType(o.type)) errors.push(`${level.id}: unknown object type "${o.type}"`);
    if (typeof o.id === 'string') signals.add(o.id);
    if (typeof o.squad === 'string') signals.add(`clear:${o.squad}`);
    if (typeof o.signal === 'string') signals.add(o.signal);
    if (typeof o.puzzle === 'string' && !PUZZLES[o.puzzle])
      errors.push(`${level.id}: unknown puzzle "${o.puzzle}"`);
  }
  for (const o of objects) {
    for (const need of [o.on, o.needs].flatMap((v) =>
      typeof v === 'string' ? v.split('+') : [],
    )) {
      if (!signals.has(need))
        errors.push(`${level.id}: ${o.type} waits for "${need}", which nothing sends`);
    }
  }
  const echoes = objects.filter((o) => o.type === 'fragment').length;
  if (echoes !== 3) errors.push(`${level.id}: has ${echoes} pieces of evidence, expected 3`);
  if (!CHAPTERS.some((c) => c.id === level.id))
    errors.push(`${level.id}: no script in src/story/story.ts`);

  errorCount += errors.length;
  warningCount += warnings.length;
  console.log(
    `${errors.length ? 'FAIL' : 'ok  '} ${level.id}  ${level.name}  (${level.map[0].length}x${level.map.length})`,
  );
  errors.forEach((m) => console.error(`       ${m}`));
  warnings.forEach((m) => console.warn(`       warning: ${m}`));
}

console.log(
  `\n${CAMPAIGN.length} levels, ${LEVEL_OBJECT_TYPES.length} object types, ${errorCount} error(s), ${warningCount} warning(s).`,
);
if (errorCount > 0) process.exit(1);
