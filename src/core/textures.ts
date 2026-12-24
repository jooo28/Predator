import Phaser from 'phaser';
import { ART } from '@/config/game';
import { drawFigure, LOOKS, STAND, stride, type Look, type Pose } from '@/core/figure';
import { seededRandom } from '@/utils/math';
import type { Theme } from '@/types';

/**
 * All game art, drawn with canvas at boot: nothing to download and nothing to
 * license. Textures are ART (2) pixels per world unit, so sprites are shown at
 * scale 1 / ART and stay sharp on large screens.
 */
export const TEX = {
  hero: 'hero',
  walker: 'walker',
  guard: 'guard',
  warden: 'warden',
  encore: 'encore',
  conductor: 'conductor',
  npc: 'npc',
  radio: 'radio',
  bug: 'bug',
  sentry: 'sentry',
  packet: 'packet',
  quill: 'quill',
  coin: 'coin',
  fragment: 'fragment',
  goal: 'goal',
  spring: 'spring',
  spike: 'spike',
  platform: 'platform',
  breakable: 'breakable',
  checkpoint: 'checkpoint',
  anchor: 'anchor',
  lever: 'lever',
  console: 'console',
  lamp: 'lamp',
  searchlight: 'searchlight',
  core: 'core',
  gantry: 'gantry',
  crate: 'crate',
  particle: 'particle',
  glow: 'glow',
  rain: 'rain',
  fog: 'fog',
  vignette: 'vignette',
  darkness: 'darkness',
  beam: 'beam',
  ring: 'ring',
  echo: 'echo',
  wave: 'wave',
  // Redrawn for every district by paintTiles().
  tileTop: 'tile-top',
  tileFill: 'tile-fill',
  tileOneway: 'tile-oneway',
  gate: 'gate',
} as const;

type Ctx = CanvasRenderingContext2D;

/** Create (or replace) a canvas texture sized in world units, with equal frames. */
export function makeTexture(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: Ctx) => void,
  frames = 1,
  scale = ART,
): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const texture = scene.textures.createCanvas(key, w * frames * scale, h * scale);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.scale(scale, scale);
  draw(ctx);
  texture.refresh();
  if (frames > 1) {
    for (let i = 0; i < frames; i++) texture.add(i, 0, i * w * scale, 0, w * scale, h * scale);
  }
}

/** Hero sheet layout. Referenced by PLAYER_SPEC. */
export const HERO = { W: 76, H: 66, HIP: 34 } as const;

const heroPoses: Pose[] = [
  // 0-3 idle breath
  ...[0, 0.5, 1, 0.5].map((b) => ({
    ...STAND,
    hip: -b * 0.6,
    lean: 0.05 + b * 0.02,
    coat: 0.05 + b * 0.05,
  })),
  // 4-11 run
  ...Array.from({ length: 8 }, (_, i) => stride((i / 8) * Math.PI * 2, 0.95, 0.3)),
  // 12 jump, 13 fall, 14 lunge, 15 throw, 16 on the line, 17 hurt
  {
    lean: 0.12,
    legF: [0.9, -0.35],
    legB: [-0.2, -0.7],
    armF: [0.9, 1.5],
    armB: [-0.7, -0.2],
    coat: 0.35,
  },
  {
    lean: 0.02,
    legF: [0.35, -0.1],
    legB: [-0.35, -0.75],
    armF: [1.7, 2.1],
    armB: [-1.5, -1.9],
    coat: -0.45,
  },
  {
    lean: 0.95,
    legF: [0.7, 0.1],
    legB: [-1.15, -1.3],
    armF: [1.4, 1.5],
    armB: [-1.0, -1.2],
    coat: 1,
  },
  {
    lean: 0.22,
    legF: [0.45, 0.15],
    legB: [-0.4, -0.55],
    armF: [1.5, 1.6],
    armB: [-0.9, -0.4],
    coat: 0.4,
  },
  {
    lean: 0.35,
    legF: [-0.1, -0.6],
    legB: [-0.55, -1.0],
    armF: [2.5, 2.6],
    armB: [-0.4, 0.1],
    coat: 0.8,
  },
  {
    lean: -0.45,
    legF: [0.5, 0.2],
    legB: [-0.1, -0.5],
    armF: [-0.9, -0.4],
    armB: [-1.3, -1.0],
    coat: -0.5,
  },
];

function sheet(
  scene: Phaser.Scene,
  key: string,
  look: Look,
  poses: Pose[],
  w: number,
  h: number,
  scale = 1,
): void {
  makeTexture(
    scene,
    key,
    w,
    h,
    (ctx) => {
      poses.forEach((pose, i) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(i * w, 0, w, h);
        ctx.clip();
        ctx.translate(i * w + w / 2, h - 32 * scale);
        ctx.scale(scale, scale);
        drawFigure(ctx, 0, 0, pose, look);
        ctx.restore();
      });
    },
    poses.length,
  );
}

function radial(ctx: Ctx, x: number, y: number, r: number, stops: Array<[number, string]>): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function poly(ctx: Ctx, fill: string, ...pts: number[]): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  ctx.fill();
}

function box(ctx: Ctx, fill: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

export function createGameTextures(scene: Phaser.Scene): void {
  sheet(scene, TEX.hero, LOOKS.hero, heroPoses, HERO.W, HERO.H);
  const walk = Array.from({ length: 4 }, (_, i) => stride((i / 4) * Math.PI * 2, 0.5, 0.06));
  sheet(scene, TEX.walker, LOOKS.thug, walk, 60, 64);
  sheet(
    scene,
    TEX.guard,
    LOOKS.guard,
    walk.map((p) => ({ ...p, armF: [0.7, 1.3] as [number, number] })),
    60,
    64,
  );
  sheet(scene, TEX.npc, LOOKS.citizen, [STAND], 60, 64);

  const raise: Pose = { ...STAND, armF: [2.4, 2.7], lean: -0.1 };
  const charge = stride(0.8, 0.8, 0.55);
  const stagger: Pose = {
    ...STAND,
    lean: -0.4,
    armF: [-0.6, -0.2],
    armB: [-1, -0.7],
    legF: [0.4, 0.2],
  };
  sheet(scene, TEX.warden, LOOKS.warden, [STAND, raise, charge, stagger], 116, 112, 1.6);
  sheet(
    scene,
    TEX.encore,
    LOOKS.encore,
    [STAND, raise, { ...STAND, armF: [1.5, 1.6], lean: 0.2 }, stagger],
    84,
    80,
    1.15,
  );
  sheet(
    scene,
    TEX.conductor,
    LOOKS.conductor,
    [STAND, raise, { ...STAND, armF: [1.5, 1.7], armB: [-1.5, -1.7] }, stagger],
    92,
    88,
    1.28,
  );

  makeTexture(scene, TEX.radio, 40, 64, (ctx) => {
    // A municipal call box: how Odile reaches the street.
    box(ctx, '#0c1016', 17, 20, 6, 44);
    box(ctx, '#46586c', 8, 6, 24, 28);
    box(ctx, '#18212c', 9, 7, 22, 26);
    for (let i = 0; i < 4; i++) box(ctx, '#5d7288', 12, 12 + i * 3, 16, 1);
    radial(ctx, 20, 28, 6, [
      [0, '#ffd98a'],
      [0.4, '#e8b23a'],
      [1, 'rgba(232,178,58,0)'],
    ]);
  });

  makeTexture(
    scene,
    TEX.bug,
    44,
    32,
    (ctx) => {
      for (let f = 0; f < 2; f++) {
        const x = f * 44;
        box(ctx, 'rgba(180,200,220,.5)', x + 4, 6, 14, f ? 1 : 2);
        box(ctx, 'rgba(180,200,220,.5)', x + 26, 6, 14, f ? 2 : 1);
        box(ctx, '#6b7c90', x + 10, 8, 24, 2);
        ctx.fillStyle = '#7d8ea3';
        ctx.beginPath();
        ctx.ellipse(x + 22, 16, 11.4, 8.4, 0, 0, 7);
        ctx.fill();
        ctx.fillStyle = '#1a222d';
        ctx.beginPath();
        ctx.ellipse(x + 22, 16.8, 10.6, 7.6, 0, 0, 7);
        ctx.fill();
        radial(ctx, x + 15, 18, 5, [
          [0, '#ff8f7a'],
          [0.45, '#e2452f'],
          [1, 'rgba(226,69,47,0)'],
        ]);
        box(ctx, '#56677b', x + 20, 24, 1, 6);
        box(ctx, '#56677b', x + 25, 24, 1, 4);
      }
    },
    2,
  );

  makeTexture(scene, TEX.sentry, 40, 40, (ctx) => {
    poly(ctx, '#0d1116', 8, 40, 14, 24, 26, 24, 32, 40);
    poly(ctx, '#72808f', 7, 9, 33, 9, 35, 26, 5, 26);
    poly(ctx, '#222b36', 8, 10, 32, 10, 34, 25, 6, 25);
    box(ctx, '#72808f', 0, 15, 9, 6);
    box(ctx, '#0d1116', 0, 16, 9, 4);
    radial(ctx, 20, 17, 7, [
      [0, '#ff9b86'],
      [0.4, '#e2452f'],
      [1, 'rgba(226,69,47,0)'],
    ]);
  });

  makeTexture(scene, TEX.packet, 20, 12, (ctx) => {
    radial(ctx, 10, 6, 6, [
      [0, '#fff1e4'],
      [0.35, '#ff6b4f'],
      [1, 'rgba(226,69,47,0)'],
    ]);
    box(ctx, '#ffd9c9', 3, 5, 14, 2);
  });
  makeTexture(scene, TEX.quill, 26, 10, (ctx) => {
    poly(ctx, '#dfe7f0', 0, 5, 8, 1, 26, 5, 8, 9);
    poly(ctx, '#8fa1b6', 0, 5, 9, 5, 26, 5, 8, 9);
    box(ctx, '#e8b23a', 1, 4.4, 8, 1.2);
  });
  makeTexture(scene, TEX.coin, 24, 24, (ctx) => {
    radial(ctx, 12, 12, 12, [
      [0, 'rgba(255,214,132,.95)'],
      [0.22, 'rgba(232,178,58,.7)'],
      [1, 'rgba(232,178,58,0)'],
    ]);
    ctx.strokeStyle = '#ffe3a6';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(12, 12, 6, 0, 7);
    ctx.stroke();
  });
  makeTexture(scene, TEX.fragment, 36, 36, (ctx) => {
    radial(ctx, 18, 18, 18, [
      [0, 'rgba(190,222,236,.55)'],
      [1, 'rgba(190,222,236,0)'],
    ]);
    ctx.strokeStyle = '#d5ecf6';
    ctx.lineWidth = 1.5;
    for (const r of [5, 9, 13]) {
      ctx.beginPath();
      ctx.arc(18, 18, r, -0.9, 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(18, 18, r, 2.24, 4.04);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(18, 18, 2.4, 0, 7);
    ctx.fill();
  });
  makeTexture(scene, TEX.goal, 56, 92, (ctx) => {
    // Service door with a lit transom.
    box(ctx, '#6d7c8e', 4, 4, 48, 88);
    box(ctx, '#0a0d12', 8, 22, 40, 70);
    box(ctx, '#171e27', 10, 24, 36, 68);
    box(ctx, '#e8b23a', 9, 8, 38, 11);
    box(ctx, '#fff0c8', 11, 10, 34, 7);
    box(ctx, '#0a0d12', 27.5, 8, 1, 11);
    ctx.strokeStyle = '#33404f';
    ctx.strokeRect(14, 30, 28, 24);
    ctx.strokeRect(14, 60, 28, 26);
    box(ctx, '#e8b23a', 40, 56, 3, 5);
  });
  makeTexture(scene, TEX.spring, 32, 32, (ctx) => {
    // Steam vent.
    poly(ctx, '#71808f', 2, 32, 5, 21, 27, 21, 30, 32);
    poly(ctx, '#19212a', 3, 32, 6, 22, 26, 22, 29, 32);
    for (let i = 0; i < 5; i++) box(ctx, '#e8b23a', 8 + i * 3.6, 23.5, 1.6, 6);
    const g = ctx.createLinearGradient(0, 21, 0, 0);
    g.addColorStop(0, 'rgba(220,230,240,.5)');
    g.addColorStop(1, 'rgba(220,230,240,0)');
    poly(ctx, '#000', 0, 0);
    ctx.fillStyle = g;
    ctx.fillRect(8, 0, 16, 21);
  });
  makeTexture(scene, TEX.spike, 32, 32, (ctx) => {
    for (let i = 0; i < 4; i++) {
      poly(ctx, '#9aa7b5', i * 8, 32, i * 8 + 4, 13, i * 8 + 8, 32);
      poly(ctx, '#2b3540', i * 8 + 1.6, 32, i * 8 + 4.6, 16, i * 8 + 8, 32);
      box(ctx, '#d9412c', i * 8 + 3.4, 13, 1.2, 4);
    }
  });
  makeTexture(scene, TEX.platform, 96, 20, (ctx) => {
    box(ctx, '#8494a6', 0, 0, 96, 20);
    box(ctx, '#1b232d', 0, 1.5, 96, 18.5);
    for (let i = 0; i < 6; i++)
      poly(ctx, '#2f3b48', i * 16 + 2, 18, i * 16 + 8, 4, i * 16 + 14, 18);
    box(ctx, '#e8b23a', 0, 0, 10, 2);
    box(ctx, '#e8b23a', 86, 0, 10, 2);
  });
  makeTexture(scene, TEX.breakable, 32, 32, (ctx) => {
    // Boarded-up planks: a lunge goes straight through.
    box(ctx, '#0c0d10', 0, 0, 32, 32);
    for (let i = 0; i < 4; i++) {
      box(ctx, i % 2 ? '#5a4736' : '#6b5440', 1, i * 8 + 0.6, 30, 6.8);
      box(ctx, '#2d2219', 1, i * 8 + 6, 30, 1);
    }
    ctx.strokeStyle = '#1a130d';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(13, 11);
    ctx.lineTo(9, 18);
    ctx.lineTo(19, 32);
    ctx.moveTo(13, 11);
    ctx.lineTo(27, 15);
    ctx.stroke();
    for (const [x, y] of [
      [4, 4],
      [27, 4],
      [4, 28],
      [27, 28],
    ])
      box(ctx, '#c3a24f', x, y, 1.6, 1.6);
  });
  makeTexture(
    scene,
    TEX.checkpoint,
    36,
    72,
    (ctx) => {
      // Gas lamp: dark until reached, then burning.
      for (let f = 0; f < 2; f++) {
        const x = f * 36;
        box(ctx, '#5f7083', x + 16, 22, 4, 50);
        box(ctx, '#0e1319', x + 17, 22, 3, 50);
        box(ctx, '#2b3643', x + 11, 68, 14, 4);
        if (f)
          radial(ctx, x + 18, 14, 18, [
            [0, 'rgba(255,226,160,1)'],
            [0.3, 'rgba(232,178,58,.75)'],
            [1, 'rgba(232,178,58,0)'],
          ]);
        poly(ctx, f ? '#ffe9b8' : '#1c252f', x + 12, 8, x + 24, 8, x + 22, 22, x + 14, 22);
        poly(ctx, '#6d7f92', x + 9, 8, x + 18, 1, x + 27, 8);
      }
    },
    2,
  );
  makeTexture(scene, TEX.anchor, 32, 32, (ctx) => {
    ctx.strokeStyle = '#8a98a8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(16, 18, 8, 0, 7);
    ctx.stroke();
    ctx.strokeStyle = '#e8b23a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(16, 18, 8, 0, 7);
    ctx.stroke();
    box(ctx, '#8a98a8', 14, 0, 4, 11);
  });
  makeTexture(
    scene,
    TEX.lever,
    32,
    32,
    (ctx) => {
      for (let f = 0; f < 2; f++) {
        const x = f * 32;
        box(ctx, '#7f8e9f', x + 6, 4, 20, 26);
        box(ctx, '#161d26', x + 7, 5, 18, 24);
        radial(
          ctx,
          x + 16,
          17,
          9,
          f
            ? [
                [0, '#fff0c8'],
                [0.4, '#e8b23a'],
                [1, 'rgba(232,178,58,0)'],
              ]
            : [
                [0, '#ff9b86'],
                [0.35, '#c7371f'],
                [1, 'rgba(199,55,31,0)'],
              ],
        );
        ctx.strokeStyle = '#93a3b5';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(x + 16, 17, 7.5, 0, 7);
        ctx.stroke();
      }
    },
    2,
  );
  makeTexture(
    scene,
    TEX.console,
    48,
    48,
    (ctx) => {
      for (let f = 0; f < 2; f++) {
        const x = f * 48;
        poly(ctx, '#7f8e9f', x + 5, 48, x + 9, 22, x + 39, 22, x + 43, 48);
        poly(ctx, '#141b23', x + 6.4, 48, x + 10, 23.4, x + 38, 23.4, x + 41.6, 48);
        box(ctx, '#7f8e9f', x + 11, 2, 26, 21);
        box(ctx, f ? '#3b2e12' : '#10202a', x + 12.5, 3.5, 23, 18);
        ctx.strokeStyle = f ? '#e8b23a' : '#a9d3e6';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let i = 0; i <= 20; i++)
          ctx.lineTo(
            x + 14 + i,
            12.5 + Math.sin(i * 0.9) * (f ? 1 : 5) * Math.sin((i / 20) * Math.PI),
          );
        ctx.stroke();
        for (let i = 0; i < 4; i++)
          box(ctx, i === 2 ? '#e8b23a' : '#56677b', x + 14 + i * 6, 29, 3, 3);
      }
    },
    2,
  );
  makeTexture(scene, TEX.lamp, 40, 40, (ctx) => {
    box(ctx, '#5f7083', 18, 0, 4, 12);
    poly(ctx, '#2a3440', 8, 20, 15, 10, 25, 10, 32, 20);
    box(ctx, '#fff0c8', 11, 20, 18, 3);
  });
  makeTexture(scene, TEX.searchlight, 40, 32, (ctx) => {
    box(ctx, '#5f7083', 16, 0, 8, 10);
    poly(ctx, '#7f8e9f', 6, 10, 34, 10, 38, 28, 2, 28);
    poly(ctx, '#18202a', 7.5, 11.5, 32.5, 11.5, 36, 26, 4, 26);
    box(ctx, '#fff6da', 4, 26, 32, 4);
  });
  makeTexture(scene, TEX.core, 40, 56, (ctx) => {
    // The Conductor's resonators.
    box(ctx, '#2a2e38', 16, 38, 8, 18);
    poly(ctx, '#b48a35', 8, 36, 12, 12, 28, 12, 32, 36);
    poly(ctx, '#5c4518', 10, 35, 14, 14, 20, 14, 20, 35);
    box(ctx, '#d7b562', 5, 34, 30, 4);
    radial(ctx, 20, 25, 10, [
      [0, '#ffb3a0'],
      [0.4, '#e2452f'],
      [1, 'rgba(226,69,47,0)'],
    ]);
  });
  makeTexture(scene, TEX.gantry, 40, 40, (ctx) => {
    box(ctx, '#d9412c', 0, 0, 40, 40);
    box(ctx, '#15181e', 2, 2, 36, 36);
    for (let i = 0; i < 4; i++)
      poly(
        ctx,
        '#e8b23a',
        i * 10 + 2,
        38,
        i * 10 + 7,
        38,
        i * 10 + 3,
        2,
        i * 10 - 2 < 2 ? 2 : i * 10 - 2,
        2,
      );
  });
  makeTexture(scene, TEX.crate, 64, 56, (ctx) => {
    box(ctx, '#4b5a5d', 0, 0, 64, 56);
    box(ctx, '#0b1113', 1.5, 1.5, 61, 54.5);
    ctx.strokeStyle = '#1f2b2e';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 52, 46);
    ctx.beginPath();
    ctx.moveTo(6, 6);
    ctx.lineTo(58, 52);
    ctx.stroke();
  });

  makeTexture(scene, TEX.particle, 8, 8, (ctx) =>
    radial(ctx, 4, 4, 4, [
      [0, '#fff'],
      [0.5, 'rgba(255,255,255,.8)'],
      [1, 'rgba(255,255,255,0)'],
    ]),
  );
  makeTexture(
    scene,
    TEX.glow,
    256,
    256,
    (ctx) =>
      radial(ctx, 128, 128, 128, [
        [0, 'rgba(255,255,255,.75)'],
        [0.25, 'rgba(255,255,255,.28)'],
        [1, 'rgba(255,255,255,0)'],
      ]),
    1,
    1,
  );
  makeTexture(
    scene,
    TEX.ring,
    256,
    256,
    (ctx) => {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(128, 128, 124, 0, 7);
      ctx.stroke();
    },
    1,
    1,
  );
  makeTexture(
    scene,
    TEX.rain,
    256,
    256,
    (ctx) => {
      const rand = seededRandom(7);
      ctx.lineWidth = 1;
      for (let i = 0; i < 62; i++) {
        const x = rand() * 256,
          y = rand() * 256,
          l = 14 + rand() * 26;
        ctx.strokeStyle = `rgba(185,205,228,${0.1 + rand() * 0.3})`;
        for (const [ox, oy] of [
          [0, 0],
          [256, 0],
          [0, -256],
          [256, -256],
        ]) {
          ctx.beginPath();
          ctx.moveTo(x + ox, y + oy);
          ctx.lineTo(x + ox - l * 0.18, y + oy + l);
          ctx.stroke();
        }
      }
    },
    1,
    1,
  );
  makeTexture(
    scene,
    TEX.fog,
    512,
    256,
    (ctx) => {
      const rand = seededRandom(19);
      for (let i = 0; i < 26; i++) {
        const x = rand() * 512,
          y = 90 + rand() * 90,
          r = 50 + rand() * 60;
        for (const ox of [-512, 0, 512])
          radial(ctx, x + ox, y, r, [
            [0, 'rgba(200,214,228,.09)'],
            [1, 'rgba(200,214,228,0)'],
          ]);
      }
    },
    1,
    1,
  );
  makeTexture(
    scene,
    TEX.vignette,
    480,
    270,
    (ctx) => {
      ctx.save();
      ctx.translate(240, 135);
      ctx.scale(1, 270 / 480);
      radial(ctx, 0, 0, 480, [
        [0, 'rgba(0,0,0,0)'],
        [0.36, 'rgba(0,0,0,0)'],
        [0.58, 'rgba(0,0,0,.7)'],
        [1, 'rgba(0,0,0,.9)'],
      ]);
      ctx.restore();
    },
    1,
    1,
  );
  makeTexture(
    scene,
    TEX.darkness,
    512,
    512,
    (ctx) => {
      const g = ctx.createRadialGradient(256, 256, 26, 256, 256, 92);
      g.addColorStop(0, 'rgba(3,5,8,0)');
      g.addColorStop(0.55, 'rgba(3,5,8,.45)');
      g.addColorStop(1, 'rgba(3,5,8,1)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
    },
    1,
    1,
  );
  makeTexture(
    scene,
    TEX.beam,
    256,
    256,
    (ctx) => {
      // Points down from the top centre, 22 degrees to each side.
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, 'rgba(255,255,255,.6)');
      g.addColorStop(1, 'rgba(255,255,255,.04)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(128, 0);
      ctx.lineTo(128 - 103, 256);
      ctx.lineTo(128 + 103, 256);
      ctx.closePath();
      ctx.fill();
    },
    1,
    1,
  );
  makeTexture(scene, TEX.echo, 32, 14, (ctx) => {
    box(ctx, 'rgba(190,224,240,.85)', 0, 0, 32, 2);
    box(ctx, 'rgba(150,200,224,.28)', 0, 2, 32, 8);
    for (let i = 0; i < 4; i++) box(ctx, 'rgba(190,224,240,.6)', i * 8 + 2, 5, 4, 1);
  });
  makeTexture(
    scene,
    TEX.wave,
    128,
    32,
    (ctx) => {
      ctx.fillStyle = 'rgba(148,196,186,.95)';
      ctx.beginPath();
      ctx.moveTo(0, 32);
      for (let x = 0; x <= 128; x += 2) ctx.lineTo(x, 7 + Math.sin((x / 128) * Math.PI * 4) * 3);
      ctx.lineTo(128, 32);
      ctx.fill();
      ctx.fillStyle = '#16302c';
      ctx.beginPath();
      ctx.moveTo(0, 32);
      for (let x = 0; x <= 128; x += 2) ctx.lineTo(x, 9.5 + Math.sin((x / 128) * Math.PI * 4) * 3);
      ctx.lineTo(128, 32);
      ctx.fill();
    },
    1,
    1,
  );
}

/** Four variants each of surface and fill, so floors never look stamped. */
export const TILE_VARIANTS = 4;

export function paintTiles(scene: Phaser.Scene, theme: Theme): void {
  const { tile, tileEdge, material } = theme;
  const rand = seededRandom(material.length * 977 + tile.charCodeAt(3));
  const shade = (a: number) => `rgba(0,0,0,${a})`;
  const lit = (a: number) => `rgba(255,255,255,${a})`;

  const body = (ctx: Ctx, x: number) => {
    box(ctx, tile, x, 0, 32, 32);
    switch (material) {
      case 'slate':
        for (let r = 0; r < 4; r++)
          for (let c = -1; c < 3; c++) {
            ctx.strokeStyle = shade(0.35);
            ctx.lineWidth = 1;
            ctx.strokeRect(x + c * 12 + (r % 2) * 6, r * 8, 12, 8);
            if (rand() > 0.72) box(ctx, lit(0.035), x + Math.max(0, c * 12), r * 8, 10, 7);
          }
        break;
      case 'brick':
        for (let r = 0; r < 4; r++) {
          box(ctx, shade(0.4), x, r * 8, 32, 1);
          for (let c = 0; c < 2; c++) {
            box(ctx, shade(0.4), x + c * 16 + (r % 2) * 8, r * 8, 1, 8);
            if (rand() > 0.6) box(ctx, 'rgba(150,86,66,.12)', x + c * 16 + 1, r * 8 + 1, 14, 6);
          }
        }
        break;
      case 'timber':
        for (let r = 0; r < 3; r++) {
          box(ctx, lit(0.03 + rand() * 0.03), x, r * 11, 32, 10);
          box(ctx, shade(0.5), x, r * 11 + 10, 32, 1);
        }
        break;
      case 'ceramic':
        for (let r = 0; r < 2; r++)
          for (let c = 0; c < 2; c++) {
            box(ctx, lit(0.025 + rand() * 0.05), x + c * 16 + 1, r * 16 + 1, 14, 14);
          }
        break;
      case 'stone': {
        const cut = 8 + Math.floor(rand() * 14);
        box(ctx, shade(0.4), x, 15, 32, 1.4);
        box(ctx, shade(0.4), x + cut, 0, 1.4, 15);
        box(ctx, shade(0.4), x + 30 - cut, 16, 1.4, 16);
        box(ctx, lit(0.03), x + cut + 2, 1, 10, 2);
        break;
      }
      case 'steel':
        box(ctx, lit(0.04), x + 1, 1, 30, 30);
        box(ctx, shade(0.3), x + 2, 2, 29, 29);
        for (const [a, b] of [
          [4, 5],
          [27, 5],
          [4, 26],
          [27, 26],
        ])
          box(ctx, lit(0.16), x + a, b, 1.6, 1.6);
        break;
      case 'velvet':
        for (let i = 0; i < 4; i++) {
          box(ctx, 'rgba(140,40,52,.2)', x + i * 8, 0, 3, 32);
          box(ctx, shade(0.25), x + i * 8 + 5, 0, 3, 32);
        }
        break;
    }
  };

  makeTexture(
    scene,
    TEX.tileFill,
    32,
    32,
    (ctx) => {
      for (let i = 0; i < TILE_VARIANTS; i++) body(ctx, i * 32);
    },
    TILE_VARIANTS,
  );
  makeTexture(
    scene,
    TEX.tileTop,
    32,
    32,
    (ctx) => {
      for (let i = 0; i < TILE_VARIANTS; i++) {
        const x = i * 32;
        body(ctx, x);
        const g = ctx.createLinearGradient(0, 0, 0, 14);
        g.addColorStop(0, lit(0.13));
        g.addColorStop(1, lit(0));
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, 32, 14);
        box(ctx, tileEdge, x, 0, 32, 2.2);
        if (theme.rain > 0 && rand() > 0.4)
          box(ctx, lit(0.35), x + rand() * 18, 0, 6 + rand() * 7, 1);
        if (material === 'velvet')
          for (let c = 0; c < 4; c++) {
            ctx.fillStyle = '#b98a4a';
            ctx.beginPath();
            ctx.arc(x + 4 + c * 8, 3, 3.4, 0, Math.PI);
            ctx.fill();
          }
      }
    },
    TILE_VARIANTS,
  );
  makeTexture(scene, TEX.tileOneway, 32, 16, (ctx) => {
    box(ctx, tileEdge, 0, 0, 32, 3);
    box(ctx, tile, 0, 3, 32, 4);
    ctx.strokeStyle = tileEdge;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.lineTo(8, 14);
    ctx.lineTo(16, 7);
    ctx.lineTo(24, 14);
    ctx.lineTo(32, 7);
    ctx.stroke();
  });
  makeTexture(scene, TEX.gate, 32, 32, (ctx) => {
    box(ctx, '#0a0d11', 0, 0, 32, 32);
    box(ctx, tileEdge, 3, 0, 26, 32);
    box(ctx, '#1a2028', 4.5, 0, 23, 32);
    for (let i = 0; i < 2; i++)
      poly(ctx, '#c7371f', 5, 8 + i * 16, 27, 2 + i * 16, 27, 6 + i * 16, 5, 12 + i * 16);
  });
}
