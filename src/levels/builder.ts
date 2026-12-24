import type { LevelDef, SpawnSpec, TileKind } from '@/types';

/** The one legend every chapter shares. */
export const LEGEND: Record<string, TileKind> = {
  '#': 'solid',
  '=': 'oneway',
  '^': 'spike',
  S: 'spring',
  B: 'breakable',
  P: 'phantom',
  H: 'echo',
};

/**
 * A small sketchpad for levels. Coordinates are tiles, inclusive at both ends,
 * with y growing downward. A figure "at row 13" stands on a floor at row 14.
 */
export class Sketch {
  private grid: string[][];
  private objects: SpawnSpec[] = [];

  constructor(
    readonly width: number,
    readonly height = 17,
  ) {
    this.grid = Array.from({ length: height }, () => Array<string>(width).fill('.'));
  }

  fill(x0: number, x1: number, y0: number, y1: number, ch = '#'): this {
    for (let y = Math.max(0, y0); y <= Math.min(this.height - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(this.width - 1, x1); x++) this.grid[y][x] = ch;
    }
    return this;
  }

  /** Solid ground from row y down to the bottom of the map. */
  floor(x0: number, x1: number, y = 14): this {
    return this.fill(x0, x1, y, this.height - 1);
  }

  /** A drop-through ledge. */
  ledge(x0: number, x1: number, y: number): this {
    return this.fill(x0, x1, y, y, '=');
  }

  /** A ledge that only exists under echo sense. */
  echo(x0: number, x1: number, y: number): this {
    return this.fill(x0, x1, y, y, 'H');
  }

  add(type: string, x: number, y: number, props: Record<string, unknown> = {}): this {
    this.objects.push({ type, x, y, ...props });
    return this;
  }

  coins(y: number, ...xs: number[]): this {
    xs.forEach((x) => this.add('coin', x, y));
    return this;
  }

  /** A line of dialogue as the player passes column x. */
  say(x: number, who: string, text: string, within: { top?: number; bottom?: number } = {}): this {
    return this.add('trigger', x, 0, { who, text, ...within });
  }

  /** A shutter across a corridor, with solid wall above it up to `top`. */
  shutter(x: number, floorRow: number, rows: number, on: string, top = 0): this {
    this.fill(x, x, top, floorRow - rows - 1);
    return this.add('gate', x, floorRow - 1, { h: rows, on });
  }

  build(
    def: Omit<LevelDef, 'legend' | 'map' | 'objects' | 'world'> & { world?: number },
  ): LevelDef {
    return {
      world: 1,
      source: 'authored',
      ...def,
      legend: LEGEND,
      map: this.grid.map((row) => row.join('')),
      objects: this.objects,
    };
  }
}
