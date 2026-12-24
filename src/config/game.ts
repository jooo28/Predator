/** Global game configuration. Change these and the whole game follows. */

export const GAME = {
  TITLE: 'PREDATOR',
  SUBTITLE: 'ECHOES OF GOTHAM',
  TAGLINE: 'The night remembers. The darkness reveals.',
  /** Visible world size in world units. The canvas renders at a multiple of this. */
  WIDTH: 960,
  HEIGHT: 540,
  /** Size of one tile, in world units. */
  TILE_SIZE: 32,
  MAX_LIVES: 5,
  FONT: '"League Gothic", "Arial Narrow", sans-serif',
  MONO: 'ui-monospace, "Cascadia Mono", Menlo, monospace',
} as const;

/** Generated art is drawn at this many texture pixels per world unit. */
export const ART = 2;

/**
 * Canvas pixels per world unit. Matched to the screen so the picture is sharp
 * on a large monitor and cheap on a small phone.
 */
export const RENDER = (() => {
  if (typeof window === 'undefined') return 1;
  const css = Math.min(window.innerWidth / 960, window.innerHeight / 540);
  const want = Math.max(css, 0.5) * (window.devicePixelRatio || 1);
  // Phone screens are dense and their GPUs are not: 1.5 is sharp enough there.
  const most = window.matchMedia('(pointer: coarse)').matches ? 1.5 : 2;
  return Math.min(most, Math.max(1, Math.ceil(want * 4) / 4));
})();

/** Draw order. Higher numbers render on top. */
export const DEPTH = {
  background: -100,
  tiles: 0,
  oneway: 1,
  hazards: 5,
  items: 10,
  platforms: 15,
  enemies: 20,
  npcs: 18,
  player: 30,
  effects: 40,
  weather: 60,
  darkness: 70,
  senseLayer: 80,
  overlay: 200,
} as const;

export const SCENES = {
  BOOT: 'Boot',
  TITLE: 'Title',
  STORY: 'Story',
  LEVEL_SELECT: 'LevelSelect',
  GAME: 'Game',
  HUD: 'Hud',
  PUZZLE: 'Puzzle',
  PAUSE: 'Pause',
  RESULT: 'Result',
} as const;

export const SAVE_KEY = 'predator.save.v1';
export const SETTINGS_KEY = 'predator.settings.v1';
export const TUNING_KEY = 'predator.tuning.v1';
