import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Object types registered in src/content (read as text: that module needs a browser). */
const source = readFileSync(resolve(process.cwd(), 'src/content/index.ts'), 'utf8');
export const LEVEL_OBJECT_TYPES = [
  ...[...source.matchAll(/registerEntity\(\s*'([^']+)'/g)].map((m) => m[1]),
  // Handled by GameScene itself.
  'trigger',
  'gantry',
];
export const hasEntityType = (type: string): boolean => LEVEL_OBJECT_TYPES.includes(type);
