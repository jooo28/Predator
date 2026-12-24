import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { tint } from '@/config/theme';
import { makeTexture, TEX } from '@/core/textures';
import { settings, usesTouch } from '@/systems/Settings';
import { sfx } from '@/core/audio';
import { seededRandom } from '@/utils/math';
import type { Theme, ThemeName } from '@/types';

type Ctx = CanvasRenderingContext2D;
type Rand = () => number;

/** Each layer repeats every PERIOD world units; textures are power-of-two. */
const PERIOD = 1080;
const H = GAME.HEIGHT;

interface Brush {
  ctx: Ctx;
  rand: Rand;
  color: string;
  light: string;
}

/** Draw so that anything crossing the right edge reappears on the left. */
function tiled(b: Brush, count: number, draw: (x: number, i: number) => void): void {
  for (let i = 0; i < count; i++) draw(((i + 0.5) * PERIOD) / count, i);
}

function rect(b: Brush, x: number, y: number, w: number, h: number, fill = b.color): void {
  b.ctx.fillStyle = fill;
  for (const o of [-PERIOD, 0, PERIOD])
    if (x + o < PERIOD && x + o + w > 0) b.ctx.fillRect(x + o, y, w, h);
}

function shape(b: Brush, pts: number[], fill = b.color): void {
  b.ctx.fillStyle = fill;
  for (const o of [-PERIOD, 0, PERIOD]) {
    b.ctx.beginPath();
    for (let i = 0; i < pts.length; i += 2) b.ctx.lineTo(pts[i] + o, pts[i + 1]);
    b.ctx.closePath();
    b.ctx.fill();
  }
}

function line(b: Brush, pts: number[], width: number, stroke = b.color): void {
  b.ctx.strokeStyle = stroke;
  b.ctx.lineWidth = width;
  for (const o of [-PERIOD, 0, PERIOD]) {
    b.ctx.beginPath();
    for (let i = 0; i < pts.length; i += 2) b.ctx.lineTo(pts[i] + o, pts[i + 1]);
    b.ctx.stroke();
  }
}

function glow(b: Brush, x: number, y: number, r: number, alpha: number): void {
  for (const o of [-PERIOD, 0, PERIOD]) {
    const g = b.ctx.createRadialGradient(x + o, y, 0, x + o, y, r);
    b.ctx.globalAlpha = alpha;
    g.addColorStop(0, b.light);
    g.addColorStop(1, `${b.light}00`);
    b.ctx.fillStyle = g;
    b.ctx.fillRect(x + o - r, y - r, r * 2, r * 2);
  }
  b.ctx.globalAlpha = 1;
}

function windows(
  b: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  density: number,
  sw = 3,
  sh = 5,
): void {
  for (let wy = y + 10; wy < Math.min(y + h, H) - 8; wy += 13) {
    for (let wx = x + 7; wx < x + w - 6; wx += 10) {
      if (b.rand() > density) continue;
      b.ctx.globalAlpha = 0.25 + b.rand() * 0.6;
      rect(b, wx, wy, sw, sh, b.light);
      b.ctx.globalAlpha = 1;
    }
  }
}

function skyline(
  b: Brush,
  n: number,
  min: number,
  max: number,
  density: number,
  crown: (x: number, y: number, w: number) => void,
): void {
  tiled(b, n, (cx) => {
    const w = (PERIOD / n) * (0.8 + b.rand() * 0.5);
    const h = min + b.rand() * (max - min);
    const x = cx - w / 2;
    rect(b, x, H - h, w, h);
    crown(x, H - h, w);
    windows(b, x, H - h, w, h, density);
  });
}

/** Graven's roofs: water tanks, listening masts, stepped crowns, mansards. */
function cityRoof(b: Brush): (x: number, y: number, w: number) => void {
  return (x, y, w) => {
    const kind = b.rand();
    if (kind < 0.28) {
      rect(b, x + w * 0.2, y - 12, w * 0.6, 12);
      rect(b, x + w * 0.35, y - 26, w * 0.3, 14);
      rect(b, x + w * 0.49, y - 56, 2, 32);
    } else if (kind < 0.5) shape(b, [x, y, x + w * 0.16, y - 24, x + w * 0.84, y - 24, x + w, y]);
    else if (kind < 0.72) {
      rect(b, x + w * 0.3, y - 26, 2, 26);
      rect(b, x + w * 0.6, y - 26, 2, 26);
      rect(b, x + w * 0.25, y - 48, w * 0.45, 26);
      shape(b, [x + w * 0.22, y - 47, x + w * 0.475, y - 60, x + w * 0.73, y - 47]);
    } else {
      rect(b, x + w * 0.5, y - 62, 2, 62);
      for (const k of [20, 32, 44]) rect(b, x + w * 0.5 - 9, y - k, 20, 1.6);
    }
  };
}

type Painter = [far: (b: Brush) => void, mid: (b: Brush) => void, near: (b: Brush) => void];

const PAINTERS: Record<ThemeName, Painter> = {
  rooftops: [
    (b) => skyline(b, 13, 170, 330, 0.12, cityRoof(b)),
    (b) => skyline(b, 8, 110, 250, 0.16, cityRoof(b)),
    (b) => skyline(b, 5, 40, 130, 0.05, cityRoof(b)),
  ],
  row: [
    (b) => skyline(b, 9, 300, 440, 0.1, cityRoof(b)),
    (b) =>
      tiled(b, 6, (x, i) => {
        // Tenement fronts with fire escapes and washing lines.
        rect(b, x - 72, 60 + (i % 3) * 34, 144, H);
        for (let f = 0; f < 5; f++) {
          const y = 170 + f * 66 + (i % 3) * 20;
          line(b, [x - 34, y, x + 30, y], 3, '#0a080d');
          line(b, i % 2 ? [x - 30, y, x + 22, y + 66] : [x + 26, y, x - 26, y + 66], 2, '#0a080d');
          for (const wx of [-56, 40]) {
            b.ctx.globalAlpha = b.rand() > 0.62 ? 0.7 : 0.08;
            rect(b, x + wx, y - 38, 15, 24, b.light);
            b.ctx.globalAlpha = 1;
          }
        }
        line(b, [x + 60, 210 + i * 9, x + 90, 224 + i * 9, x + 122, 212 + i * 9], 1);
        for (let k = 0; k < 3; k++) rect(b, x + 68 + k * 16, 216 + i * 9, 10, 18);
      }),
    (b) =>
      tiled(b, 4, (x) => {
        // Hanging tannery lanterns over the lane.
        rect(b, x - 3, 250, 6, 290);
        line(b, [x, 256, x + 40, 256, x + 40, 276], 3);
        shape(b, [x + 30, 276, x + 50, 276, x + 46, 300, x + 34, 300], b.light);
        glow(b, x + 40, 288, 110, 0.5);
        rect(b, x - 100, 470, 60, 70);
        rect(b, x - 108, 462, 76, 10);
      }),
  ],
  docks: [
    (b) => {
      skyline(b, 11, 90, 170, 0.14, cityRoof(b));
      rect(b, 0, 455, PERIOD, 90);
    },
    (b) => {
      tiled(b, 3, (x) => {
        // Level-luffing cranes.
        line(b, [x - 26, H, x - 8, 210], 7);
        line(b, [x + 26, H, x + 8, 210], 7);
        for (let k = 0; k < 5; k++)
          line(b, [x - 24 + k * 3, 500 - k * 58, x + 20 - k * 3, 448 - k * 58], 2);
        rect(b, x - 22, 186, 46, 30);
        line(b, [x, 190, x + 150, 90], 6);
        line(b, [x - 10, 186, x - 6, 120, x + 146, 92], 2);
        line(b, [x + 146, 92, x + 146, 260], 1.5);
        rect(b, x + 4, 194, 10, 8, b.light);
      });
      shape(b, [600, 430, 900, 430, 880, 500, 625, 500]);
      rect(b, 700, 390, 90, 42);
      rect(b, 725, 340, 22, 52);
      for (let k = 0; k < 7; k++) rect(b, 706 + k * 12, 402, 5, 5, b.light);
    },
    (b) =>
      tiled(b, 6, (x, i) => {
        const n = 1 + (i % 3);
        for (let k = 0; k < n; k++) {
          rect(b, x - 76, 470 - k * 46, 146, 44);
          for (let r = 0; r < 12; r++)
            rect(b, x - 70 + r * 12, 474 - k * 46, 2, 36, 'rgba(120,160,164,.1)');
        }
        rect(b, x + 82, 380, 5, 160);
      }),
  ],
  sanatorium: [
    (b) =>
      tiled(b, 6, (x) => {
        rect(b, x - 90, 0, 180, H);
        // Tall arched ward windows, moon behind.
        b.ctx.globalAlpha = 0.5;
        for (const o of [-46, 46]) {
          rect(b, x + o - 24, 120, 48, 240, '#6f8a80');
          shape(
            b,
            [x + o - 24, 121, x + o - 14, 96, x + o, 86, x + o + 14, 96, x + o + 24, 121],
            '#6f8a80',
          );
        }
        b.ctx.globalAlpha = 1;
        for (const o of [-46, 46]) {
          rect(b, x + o - 1.5, 86, 3, 274);
          for (let k = 0; k < 6; k++) rect(b, x + o - 24, 140 + k * 38, 48, 2.5);
        }
      }),
    (b) => {
      rect(b, 0, 0, PERIOD, 46);
      tiled(b, 5, (x, i) => {
        rect(b, x - 9, 0, 18, H);
        rect(b, x - 16, 40, 32, 16);
        // Filing stacks, drawers left open.
        for (let k = 0; k < 6; k++) {
          rect(b, x + 40, 300 + k * 42, 100, 39);
          rect(b, x + 80, 316 + k * 42, 20, 4, 'rgba(150,180,168,.22)');
          if ((k + i) % 4 === 0) rect(b, x + 34, 304 + k * 42, 112, 20, 'rgba(150,180,168,.1)');
        }
      });
    },
    (b) =>
      tiled(b, 4, (x) => {
        line(b, [x, 0, x, 92], 2);
        shape(b, [x - 28, 106, x - 10, 90, x + 10, 90, x + 28, 106]);
        rect(b, x - 20, 106, 40, 3, b.light);
        glow(b, x, 112, 120, 0.34);
        rect(b, x + 90, 440, 90, 10);
        rect(b, x + 94, 450, 4, 90);
        rect(b, x + 172, 450, 4, 90);
      }),
  ],
  undercroft: [
    (b) => {
      rect(b, 0, 0, PERIOD, H);
      tiled(b, 5, (x) => {
        b.ctx.fillStyle = 'rgba(70,96,78,.32)';
        for (const o of [-PERIOD, 0, PERIOD]) {
          b.ctx.beginPath();
          b.ctx.arc(x + o, 300, 82, Math.PI, 0);
          b.ctx.lineTo(x + o + 82, H);
          b.ctx.lineTo(x + o - 82, H);
          b.ctx.fill();
        }
      });
    },
    (b) =>
      tiled(b, 4, (x) => {
        rect(b, x - 34, 120, 68, H);
        rect(b, x - 46, 104, 92, 22);
        b.ctx.strokeStyle = b.color;
        b.ctx.lineWidth = 44;
        for (const o of [-PERIOD, 0, PERIOD]) {
          b.ctx.beginPath();
          b.ctx.arc(x + o + 135, 150, 122, Math.PI, 0);
          b.ctx.stroke();
        }
        rect(b, x - 135, 0, 270, 40);
        for (let k = 0; k < 9; k++) rect(b, x - 34, 140 + k * 44, 68, 2, 'rgba(0,0,0,.35)');
      }),
    (b) => {
      rect(b, 0, 58, PERIOD, 15);
      rect(b, 0, 84, PERIOD, 8);
      tiled(b, 6, (x, i) => {
        rect(b, x - 7, 50, 14, 32);
        if (i % 2) {
          rect(b, x + 60, 92, 9, H);
          line(b, [x + 64, 200, x + 64, 210], 20);
        } else {
          rect(b, x + 30, 74, 8, 10, b.light);
          glow(b, x + 34, 82, 70, 0.4);
        }
      });
    },
  ],
  tower: [
    (b) => skyline(b, 14, 60, 190, 0.22, cityRoof(b)),
    (b) => {
      // Inside a glass curtain wall: mullions over the storm.
      tiled(b, 9, (x) => {
        rect(b, x - 5, 0, 10, H);
        line(b, [x, 0, x + 60, 270], 2);
        line(b, [x + 60, 270, x, H], 2);
      });
      for (let k = 0; k < 4; k++) rect(b, 0, k * 142 + 30, PERIOD, 12);
    },
    (b) =>
      tiled(b, 3, (x) => {
        rect(b, x - 24, 0, 48, H);
        rect(b, x - 14, 0, 2, H, 'rgba(240,215,154,.35)');
        rect(b, x + 12, 0, 2, H, 'rgba(240,215,154,.35)');
        shape(b, [x - 24, 60, x - 60, 0, x - 24, 0]);
        shape(b, [x + 24, 60, x + 60, 0, x + 24, 0]);
      }),
  ],
  prison: [
    (b) => {
      rect(b, 0, 210, PERIOD, H);
      tiled(b, 3, (x) => {
        shape(b, [x - 26, 210, x - 20, 110, x + 20, 110, x + 26, 210]);
        rect(b, x - 32, 82, 64, 30);
        shape(b, [x - 38, 84, x, 58, x + 38, 84]);
        rect(b, x - 24, 90, 48, 10, b.light);
        glow(b, x, 95, 120, 0.4);
      });
      windows(b, 0, 230, PERIOD, 200, 0.06, 4, 6);
    },
    (b) => {
      for (let r = 0; r < 3; r++) {
        const y = 150 + r * 128;
        rect(b, 0, y + 100, PERIOD, 12);
        line(b, [0, y + 74, PERIOD, y + 74], 2);
        tiled(b, 8, (x) => {
          rect(b, x - 62, y, 24, 104);
          for (let k = 0; k < 9; k++) rect(b, x - 34 + k * 10, y + 14, 3, 88);
          rect(b, x - 40, y, 110, 14);
        });
      }
    },
    (b) => {
      tiled(b, 4, (x) => {
        rect(b, x - 14, 0, 28, H);
        rect(b, x - 22, 0, 44, 18);
      });
      line(b, [0, 40, PERIOD, 40], 4);
      for (let k = 0; k < 40; k++) line(b, [k * 27, 40, k * 27 + 13, 26, k * 27 + 27, 40], 1.4);
    },
  ],
  train: [
    (b) => {
      rect(b, 0, 0, PERIOD, H);
      tiled(b, 6, (x) => rect(b, x - 52, 90, 104, 260, 'rgba(90,104,140,.14)'));
    },
    (b) => {
      rect(b, 0, 0, PERIOD, 40);
      tiled(b, 5, (x, i) => {
        rect(b, x - 13, 0, 26, H);
        if (i % 2 === 0) {
          rect(b, x + 60, 150, 26, 5, b.light);
          glow(b, x + 73, 152, 120, 0.65);
        }
      });
    },
    (b) => {
      rect(b, 0, 66, PERIOD, 5);
      rect(b, 0, 78, PERIOD, 3);
      tiled(b, 3, (x) => rect(b, x - 6, 0, 12, 82));
    },
  ],
  theatre: [
    (b) => {
      rect(b, 0, 0, PERIOD, H);
      tiled(b, 5, (x) => {
        // Tiers of boxes, each with a lamp and nobody in it.
        for (let r = 0; r < 3; r++) {
          const y = 110 + r * 120;
          b.ctx.fillStyle = 'rgba(0,0,0,.45)';
          for (const o of [-PERIOD, 0, PERIOD]) {
            b.ctx.beginPath();
            b.ctx.arc(x + o, y + 20, 58, Math.PI, 0);
            b.ctx.lineTo(x + o + 58, y + 62);
            b.ctx.lineTo(x + o - 58, y + 62);
            b.ctx.fill();
          }
          rect(b, x - 72, y + 62, 144, 16, '#5d2a2c');
          rect(b, x - 72, y + 62, 144, 2, '#b98a4a');
          glow(b, x, y + 34, 48, 0.35);
        }
      });
    },
    (b) =>
      tiled(b, 6, (x, i) => {
        const w = 60;
        for (let k = 0; k < 5; k++) {
          b.ctx.globalAlpha = 1;
          shape(
            b,
            [
              x - w + k * 24,
              0,
              x - w + k * 24 + 26,
              0,
              x - w + k * 24 + 20 + (i % 2) * 8,
              430 - k * 14,
              x - w + k * 24 + 2,
              440 - k * 14,
            ],
            k % 2 ? '#2f0f17' : '#3c141d',
          );
        }
      }),
    (b) => {
      for (let i = 0; i < 9; i++) {
        const x = (i * PERIOD) / 9;
        b.ctx.fillStyle = '#4b1620';
        for (const o of [-PERIOD, 0, PERIOD]) {
          b.ctx.beginPath();
          b.ctx.ellipse(x + o + 60, 0, 66, 62, 0, 0, Math.PI);
          b.ctx.fill();
        }
        line(b, [x + 4, 20, x + 30, 52, x + 60, 60, x + 90, 52, x + 116, 20], 2.5, '#b98a4a');
      }
      tiled(b, 3, (x) => glow(b, x, 500, 130, 0.35));
    },
  ],
  belfry: [
    (b) => skyline(b, 16, 40, 130, 0.2, cityRoof(b)),
    (b) => {
      const cx = 540;
      b.ctx.globalAlpha = 0.85;
      glow(b, cx, 240, 300, 0.3);
      b.ctx.globalAlpha = 1;
      b.ctx.strokeStyle = b.color;
      b.ctx.lineWidth = 16;
      b.ctx.beginPath();
      b.ctx.arc(cx, 240, 196, 0, 7);
      b.ctx.stroke();
      b.ctx.lineWidth = 3;
      b.ctx.beginPath();
      b.ctx.arc(cx, 240, 158, 0, 7);
      b.ctx.stroke();
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        line(
          b,
          [
            cx + Math.cos(a) * 158,
            240 + Math.sin(a) * 158,
            cx + Math.cos(a) * 192,
            240 + Math.sin(a) * 192,
          ],
          k % 3 ? 5 : 12,
        );
      }
      line(b, [cx, 240, cx - 60, 130], 9);
      line(b, [cx, 240, cx + 14, 96], 6);
      for (const x of [120, 960]) {
        b.ctx.lineWidth = 9;
        b.ctx.beginPath();
        b.ctx.arc(x, 330, 74, 0, 7);
        b.ctx.stroke();
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2;
          line(
            b,
            [
              x + Math.cos(a) * 74,
              330 + Math.sin(a) * 74,
              x + Math.cos(a) * 92,
              330 + Math.sin(a) * 92,
            ],
            12,
          );
        }
      }
    },
    (b) =>
      tiled(b, 4, (x) => {
        rect(b, x - 18, 0, 36, H);
        for (const d of [-1, 1]) shape(b, [x + 18 * d, 40, x + 90 * d, 0, x + 18 * d, 0]);
        rect(b, x - 26, 380, 52, 14);
      }),
  ],
};

export interface Scenery {
  update(time: number, delta: number): void;
}

/** The district whose layers are painted right now, so a respawn can reuse them. */
let painted: ThemeName | null = null;

/** Parallax backdrop plus the weather that belongs to a district. */
export function createScenery(scene: Phaser.Scene, name: ThemeName, theme: Theme): Scenery {
  const scale = usesTouch() ? 1 : 2;
  const px = (512 * scale) / H;
  /** Two copies side by side: a layer is wider than the view, so two always cover it. */
  const layers: Phaser.GameObjects.Image[][] = [];
  const fresh = painted !== name;
  painted = name;
  const cam = scene.cameras.main;
  // Under camera zoom, a pinned object's visible area starts at this offset.
  const ox = cam.width / 2;
  const oy = cam.height / 2;

  if (fresh) {
    makeTexture(
      scene,
      'scene-sky',
      2,
      H,
      (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, theme.skyTop);
        g.addColorStop(0.85, theme.skyBottom);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 2, H);
      },
      1,
      1,
    );
  }
  scene.add
    .image(ox, oy, 'scene-sky')
    .setDisplaySize(GAME.WIDTH + 4, H + 4)
    .setScrollFactor(0)
    .setDepth(DEPTH.background);

  if (theme.rain > 0) {
    const moon = scene.add
      .image(ox + 250, oy - 130, TEX.glow)
      .setScrollFactor(0)
      .setDepth(DEPTH.background);
    moon
      .setTint(tint(theme.tileEdge))
      .setAlpha(0.5)
      .setScale(2.3)
      .setBlendMode(Phaser.BlendModes.ADD);
  }

  PAINTERS[name].forEach((paint, i) => {
    const key = `scene-${i}`;
    if (fresh) {
      if (scene.textures.exists(key)) scene.textures.remove(key);
      const texture = scene.textures.createCanvas(key, 1024 * scale, 512 * scale)!;
      const ctx = texture.getContext();
      ctx.scale((1024 * scale) / PERIOD, px);
      paint({
        ctx,
        rand: seededRandom(name.length * 131 + i * 17 + 5),
        color: theme.layers[i],
        light: theme.light,
      });
      // Haze settles between layers, which is what gives the city its depth.
      const haze = ctx.createLinearGradient(0, H * 0.35, 0, H);
      haze.addColorStop(0, `${theme.skyBottom}00`);
      haze.addColorStop(1, `${theme.skyBottom}${['90', '58', '20'][i]}`);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, PERIOD, H);
      texture.refresh();
    }
    layers.push(
      [0, 1].map(() =>
        scene.add
          .image(ox, oy, key)
          .setOrigin(0, 0.5)
          .setScale(PERIOD / (1024 * scale), 1 / px)
          .setScrollFactor(0)
          .setDepth(DEPTH.background + 1 + i * 2),
      ),
    );
  });

  const fogs = [0, 1].map((i) =>
    scene.add
      .tileSprite(ox, oy + 90 + i * 70, 512, 256, TEX.fog)
      .setScrollFactor(0)
      .setScale(2, 1.5)
      .setAlpha(theme.fog)
      .setTint(tint(theme.tileEdge))
      .setDepth(i ? DEPTH.weather : DEPTH.background + 4),
  );
  const rains =
    theme.rain > 0
      ? [0, 1].map((i) =>
          scene.add
            .tileSprite(ox, oy, (GAME.WIDTH + 8) / (1 + i), (H + 8) / (1 + i), TEX.rain)
            .setScrollFactor(0)
            .setScale(1 + i)
            .setAlpha(theme.rain * (i ? 0.5 : 0.75))
            .setDepth(i ? DEPTH.weather : DEPTH.background + 6),
        )
      : [];
  const flash = scene.add
    .rectangle(ox, oy, GAME.WIDTH + 8, H + 8, 0xb9cdf0, 0)
    .setScrollFactor(0)
    .setDepth(DEPTH.background + 1);
  scene.add
    .image(ox, oy, TEX.vignette)
    .setDisplaySize(GAME.WIDTH + 4, H + 4)
    .setScrollFactor(0)
    .setDepth(DEPTH.senseLayer + 1);

  let nextFlash = 5000 + Math.random() * 6000;
  let drift = 0;
  const factors = [0.08, 0.22, 0.5];
  return {
    update(time, delta) {
      const dt = Math.min(delta, 50) / 1000;
      const motion = settings.calm ? 0.25 : 1;
      drift += (theme.drift ?? 0) * dt * motion;
      layers.forEach((layer, i) => {
        const travelled = cam.scrollX * factors[i] + drift * (0.35 + i * 0.5);
        const x = ox - PERIOD / 2 - (((travelled % PERIOD) + PERIOD) % PERIOD);
        const y = oy - Math.min(0, cam.scrollY + oy - H / 2) * 0.02 * (i + 1);
        layer.forEach((copy, side) => copy.setPosition(x + side * PERIOD, y));
      });
      fogs.forEach(
        (fog, i) => (fog.tilePositionX = cam.scrollX * (0.15 + i * 0.35) + time * 0.006 * (i + 1)),
      );
      rains.forEach((rain, i) => {
        rain.tilePositionY -= (900 + i * 260) * dt * motion;
        rain.tilePositionX = cam.scrollX * (0.4 + i * 0.3) - rain.tilePositionY * 0.18;
      });
      if (theme.lightning && !settings.calm) {
        nextFlash -= delta;
        if (nextFlash <= 0) {
          nextFlash = 9000 + Math.random() * 13000;
          scene.tweens.add({
            targets: flash,
            fillAlpha: { from: 0.45, to: 0 },
            duration: 620,
            ease: 'Expo.easeOut',
          });
          scene.time.delayedCall(500 + Math.random() * 900, () => sfx.play('thunder'));
        }
      }
    },
  };
}
