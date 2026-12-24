/**
 * Shared, framework-free types.
 *
 * Nothing here imports Phaser, so the validator, the patrol generator and the
 * unit tests can use it in plain Node.
 */

/**
 * The kinds of tile the level loader understands.
 *  - `breakable` solid, shattered by a lunge
 *  - `phantom`   looks solid, is not; echo sense gives it away
 *  - `echo`      a ledge that exists only while echo sense is on
 */
export type TileKind = 'solid' | 'oneway' | 'spike' | 'spring' | 'breakable' | 'phantom' | 'echo';

/** A point in **tile** units (fractional values are allowed). */
export interface TilePoint {
  x: number;
  y: number;
}

/** One thing to place in a level. `type` is looked up in the entity registry. */
export interface SpawnSpec {
  type: string;
  x: number;
  y: number;
  [key: string]: unknown;
}

/** Something that advances through the level and must be outrun. */
export interface ChaserSpec {
  kind: 'water' | 'collapse';
  /** Water rises (rows); collapse moves right (columns). Tile units. */
  start: number;
  end: number;
  /** World units per second. */
  speed: number;
}

export interface LevelDef {
  id: string;
  world: number;
  name: string;
  theme?: ThemeName;
  tileSize?: number;
  playerStart: TilePoint;
  /** Maps single characters in `map` to a tile kind. Unlisted chars are empty. */
  legend: Record<string, TileKind>;
  /** Equal-length rows of characters. */
  map: string[];
  objects?: SpawnSpec[];
  hint?: string;
  /** Target time in seconds for an S rank. */
  parTime?: number;
  /** 0 = fully lit, 1 = only the lamp around the player. */
  darkness?: number;
  chaser?: ChaserSpec;
  source?: 'authored' | 'ai' | 'procedural';
}

export type ThemeName =
  | 'rooftops'
  | 'row'
  | 'docks'
  | 'sanatorium'
  | 'undercroft'
  | 'tower'
  | 'prison'
  | 'train'
  | 'theatre'
  | 'belfry';

export type MusicTrack =
  | 'title'
  | 'street'
  | 'stealth'
  | 'dread'
  | 'climb'
  | 'chase'
  | 'theatre'
  | 'boss'
  | 'dawn'
  | 'lost';

export type Ambience = 'rain' | 'harbour' | 'hum' | 'drip' | 'train' | 'hush' | 'wind';

export type TileMaterial = 'slate' | 'brick' | 'timber' | 'ceramic' | 'stone' | 'steel' | 'velvet';

export interface Theme {
  skyTop: string;
  skyBottom: string;
  /** Silhouette colours, far to near. */
  layers: [string, string, string];
  /** Lit windows and lamps. */
  light: string;
  tile: string;
  tileEdge: string;
  material: TileMaterial;
  rain: number;
  fog: number;
  lightning?: boolean;
  /** World units per second the backdrop scrolls by itself (trains). */
  drift?: number;
  music: MusicTrack;
  ambience: Ambience;
}

/** Payloads for the global event bus. */
export interface GameEvents {
  'coins:changed': { coins: number };
  'lives:changed': { lives: number };
  'score:changed': { score: number };
  'fragments:changed': { fragments: number; total: number };
  'level:started': { levelId: string; name: string };
  'level:complete': { levelId: string; score: number };
  'game:over': { levelId: string; score: number };
  'checkpoint:reached': { levelId: string };
  'player:dashed': { ready: boolean };
  'sense:changed': { active: boolean; energy: number };
  'exposure:changed': { value: number; hidden: boolean };
  'boss:changed': { name: string; hp: number; max: number } | null;
  'evidence:found': { title: string; text: string };
  objective: { text: string };
  prompt: { text: string };
  bark: { who: string; text: string };
  'ai:status': { online: boolean };
  toast: { text: string };
  'tuning:changed': { key: string; value: number };
}

/** Result handed to the ResultScene. */
export interface RunResult {
  outcome: 'complete' | 'gameover';
  levelId: string;
  coins: number;
  score: number;
  lives: number;
  timeMs: number;
  fragments: number;
  fragmentsTotal: number;
  deaths: number;
  rank?: Rank;
}

export type Rank = 'S' | 'A' | 'B' | 'C';
