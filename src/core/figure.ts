/**
 * The character rig. Every person in Graven is drawn by this one function from
 * a pose (joint angles) and a look (coat, headgear, rim light), so new cast
 * members are data rather than image files.
 *
 * Figures face right. The origin is the hip; feet land at y = +30.
 */
export interface Pose {
  /** Hip height above its rest position. */
  hip?: number;
  /** Torso lean, radians, forward positive. */
  lean?: number;
  /** [thigh, shin] angles from straight down, radians, forward positive. */
  legF: [number, number];
  legB: [number, number];
  /** [upper, fore] arm angles from straight down. */
  armF: [number, number];
  armB: [number, number];
  /** Coat tail swing, -1..1 (backwards positive). */
  coat?: number;
}

export interface Look {
  head: 'heron' | 'cap' | 'helmet' | 'bare' | 'porcelain' | 'horns' | 'plate';
  cloth: string;
  dark: string;
  rim: string;
  /** Eye or lens colour. */
  eye?: string;
  bulk?: number;
  longCoat?: boolean;
  prop?: 'baton' | 'lantern' | 'cane' | 'hammer';
}

type Ctx = CanvasRenderingContext2D;

const THIGH = 15;
const SHIN = 15;
const UPPER = 10;
const FORE = 11;

function joint(x: number, y: number, len: number, angle: number): [number, number] {
  return [x + Math.sin(angle) * len, y + Math.cos(angle) * len];
}

function limb(ctx: Ctx, pts: Array<[number, number]>, w0: number, w1: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    ctx.lineWidth = i === 0 ? w0 : w1;
    ctx.beginPath();
    ctx.moveTo(...pts[i]);
    ctx.lineTo(...pts[i + 1]);
    ctx.stroke();
  }
}

export function drawFigure(ctx: Ctx, x: number, y: number, pose: Pose, look: Look): void {
  const bulk = look.bulk ?? 1;
  const lean = pose.lean ?? 0;
  ctx.save();
  ctx.translate(x, y - (pose.hip ?? 0));

  const paint = (cloth: string, dark: string, detail: boolean) => {
    const neck: [number, number] = [Math.sin(lean) * 19, -Math.cos(lean) * 19];
    const shoulder: [number, number] = [neck[0] * 0.86, neck[1] * 0.86 + 1];
    const head: [number, number] = [neck[0] + Math.sin(lean) * 7 + 1, neck[1] - 6];

    const leg = (angles: [number, number], offset: number, color: string) => {
      const hip: [number, number] = [offset, 0];
      const knee = joint(hip[0], hip[1], THIGH, angles[0]);
      const foot = joint(knee[0], knee[1], SHIN - 1, angles[1]);
      limb(ctx, [hip, knee, foot], 6.4 * bulk, 4.8 * bulk, color);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(foot[0] + 2.4, foot[1] + 0.4, 4.6 * bulk, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    const arm = (angles: [number, number], color: string, holds: boolean) => {
      const elbow = joint(shoulder[0], shoulder[1], UPPER * bulk, angles[0]);
      const hand = joint(elbow[0], elbow[1], FORE * bulk, angles[1]);
      limb(ctx, [shoulder, elbow, hand], 5.4 * bulk, 4.4 * bulk, color);
      if (!holds) return;
      ctx.strokeStyle = detail ? '#6b5a48' : color;
      ctx.lineWidth = 2.4;
      if (look.prop === 'baton' || look.prop === 'cane') {
        const tip = joint(hand[0], hand[1], look.prop === 'cane' ? 18 : 12, angles[1] + 0.9);
        ctx.beginPath();
        ctx.moveTo(...hand);
        ctx.lineTo(...tip);
        ctx.stroke();
      } else if (look.prop === 'hammer') {
        const tip = joint(hand[0], hand[1], 17, angles[1] + 1.5);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(...hand);
        ctx.lineTo(...tip);
        ctx.stroke();
        ctx.fillStyle = detail ? '#8d939e' : color;
        ctx.fillRect(tip[0] - 5, tip[1] - 6, 10, 12);
      } else if (look.prop === 'lantern') {
        ctx.fillStyle = detail ? '#f3d58a' : color;
        ctx.fillRect(hand[0] - 1, hand[1], 6, 7);
      }
    };

    arm(pose.armB, dark, false);
    leg(pose.legB, -1.5, dark);

    // Coat tails: split at the back, longer than the knee on the hero.
    const swing = pose.coat ?? 0;
    const length = look.longCoat ? 25 : 11;
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(shoulder[0] - 7 * bulk, shoulder[1] - 1);
    ctx.quadraticCurveTo(shoulder[0], shoulder[1] - 5, shoulder[0] + 6.5 * bulk, shoulder[1]);
    ctx.lineTo(6.5 * bulk, 2);
    ctx.lineTo(5 * bulk - swing * 4, length * 0.62);
    ctx.lineTo(0 - swing * 6, length * 0.42);
    ctx.lineTo(-5 - swing * 15, length - Math.abs(swing) * 7);
    ctx.quadraticCurveTo(-8 * bulk - swing * 4, length * 0.3, -6.5 * bulk, -3);
    ctx.closePath();
    ctx.fill();

    leg(pose.legF, 1.5, cloth);

    if (detail && look.longCoat) {
      ctx.strokeStyle = 'rgba(0,0,0,.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(shoulder[0] + 3, shoulder[1]);
      ctx.lineTo(3 - swing * 3, length * 0.5);
      ctx.stroke();
      ctx.strokeStyle = look.rim;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6 * bulk, -2);
      ctx.lineTo(6 * bulk, -1);
      ctx.stroke();
    }

    drawHead(ctx, head[0], head[1], lean, look, cloth, detail);
    arm(pose.armF, detail ? cloth : dark, true);
  };

  // Rim light first, nudged toward the sky; then the figure over it.
  ctx.save();
  ctx.translate(-0.9, -1.1);
  paint(look.rim, look.rim, false);
  ctx.restore();
  paint(look.cloth, look.dark, true);
  ctx.restore();
}

function drawHead(
  ctx: Ctx,
  x: number,
  y: number,
  lean: number,
  look: Look,
  color: string,
  detail: boolean,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean * 0.35);
  ctx.fillStyle = color;
  const disc = (r: number, fill = color) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const eye = (ex: number, ey: number, r: number) => {
    if (!detail || !look.eye) return;
    ctx.fillStyle = look.eye;
    ctx.beginPath();
    ctx.arc(ex, ey, r, 0, Math.PI * 2);
    ctx.fill();
  };

  switch (look.head) {
    case 'heron': {
      // A wading bird, not a cowl: smooth crown, swept crest, long blade of a beak.
      disc(6);
      ctx.beginPath();
      ctx.moveTo(-2, -5.6);
      ctx.quadraticCurveTo(-9, -8, -16, -4.4);
      ctx.quadraticCurveTo(-9, -4.6, -5, -0.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = detail ? '#7e8b9b' : color;
      ctx.beginPath();
      ctx.moveTo(3.6, -3.4);
      ctx.lineTo(18, 2.6);
      ctx.lineTo(4.4, 3.4);
      ctx.closePath();
      ctx.fill();
      eye(3.2, -1.2, 2);
      break;
    }
    case 'cap':
      disc(5.2, detail ? '#8b7464' : color);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-6, -1.6);
      ctx.quadraticCurveTo(-5, -8, 2, -7);
      ctx.lineTo(9, -2.2);
      ctx.closePath();
      ctx.fill();
      break;
    case 'helmet':
      disc(5.2, detail ? '#7c6e64' : color);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, -1, 6.6, Math.PI, 0);
      ctx.lineTo(8.4, 0.6);
      ctx.lineTo(-8, 0.6);
      ctx.closePath();
      ctx.fill();
      eye(3, 1.8, 1.2);
      break;
    case 'plate':
      ctx.fillRect(-7, -7, 14, 14);
      if (detail) {
        ctx.fillStyle = '#0a0b0e';
        ctx.fillRect(0, -2.4, 7.4, 3.4);
      }
      eye(4, -0.8, 1.5);
      break;
    case 'porcelain':
      disc(6, detail ? '#ece6da' : color);
      if (detail) {
        ctx.fillStyle = '#2a1016';
        ctx.fillRect(1.6, -2, 3.2, 1.2);
        ctx.fillRect(2.4, 2.4, 2.6, 0.8);
        ctx.fillStyle = look.dark;
        ctx.beginPath();
        ctx.arc(-1.4, -1.8, 6.4, Math.PI * 0.72, Math.PI * 1.72);
        ctx.fill();
      }
      break;
    case 'horns':
      disc(5.8);
      // Gramophone bells where the ears should be.
      ctx.fillStyle = detail ? '#b48a35' : color;
      ctx.beginPath();
      ctx.moveTo(-3, -1);
      ctx.lineTo(-15, -9);
      ctx.quadraticCurveTo(-18, 0, -14, 6);
      ctx.closePath();
      ctx.fill();
      eye(3, -1, 1.7);
      break;
    default:
      disc(5.4, detail ? '#9a8474' : color);
      ctx.fillStyle = detail ? look.dark : color;
      ctx.beginPath();
      ctx.arc(-0.8, -1.4, 5.8, Math.PI * 0.85, Math.PI * 1.95);
      ctx.fill();
  }
  ctx.restore();
}

export const LOOKS = {
  hero: {
    head: 'heron',
    cloth: '#1b2430',
    dark: '#0e141c',
    rim: '#8ba0bb',
    eye: '#ffc34a',
    longCoat: true,
  },
  thug: { head: 'cap', cloth: '#3a3032', dark: '#231c1f', rim: '#8a7468', prop: 'baton' },
  guard: {
    head: 'helmet',
    cloth: '#2f3b45',
    dark: '#1c242b',
    rim: '#7e93a3',
    eye: '#ff6a4d',
    prop: 'lantern',
  },
  warden: {
    head: 'plate',
    cloth: '#3b3f48',
    dark: '#24272e',
    rim: '#a9b0bd',
    eye: '#ff5a44',
    bulk: 1.45,
    prop: 'hammer',
  },
  encore: {
    head: 'porcelain',
    cloth: '#3a0f19',
    dark: '#1a070c',
    rim: '#d9a06a',
    longCoat: true,
    prop: 'cane',
  },
  conductor: {
    head: 'horns',
    cloth: '#2b2620',
    dark: '#16130f',
    rim: '#d7bd84',
    eye: '#ff5a44',
    longCoat: true,
    prop: 'baton',
  },
  citizen: { head: 'bare', cloth: '#4a3f3a', dark: '#2a2321', rim: '#a08d7c', longCoat: true },
} satisfies Record<string, Look>;

export const STAND: Pose = {
  legF: [0.1, 0.02],
  legB: [-0.16, -0.2],
  armF: [0.12, 0.35],
  armB: [-0.1, 0.2],
  coat: 0.05,
};

/** Walk or run cycle. `reach` is stride length: about 0.5 to walk, 0.95 to run. */
export function stride(phase: number, reach: number, lean: number): Pose {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const bend = (v: number) => Math.max(0, v) * reach * 1.25;
  return {
    hip: Math.abs(c) * 2.2 * reach - 1.4 * reach,
    lean,
    legF: [s * reach, s * reach - bend(-c) - 0.08],
    legB: [-s * reach, -s * reach - bend(c) - 0.08],
    armF: [-s * reach * 0.8, -s * reach * 0.8 + 0.9 * reach],
    armB: [s * reach * 0.8, s * reach * 0.8 + 0.9 * reach],
    coat: reach * (0.62 + 0.18 * c),
  };
}
