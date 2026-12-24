import type Phaser from 'phaser';
import { ART } from '@/config/game';
import { TEX } from '@/core/textures';

export const SCALE = 1 / ART;

/** Size a dynamic body in world units; the offset is from the frame's top-left. */
export function fitBody(
  body: Phaser.Physics.Arcade.Body,
  w: number,
  h: number,
  ox: number,
  oy: number,
): void {
  body.setSize(w * ART, h * ART, false);
  body.setOffset(ox * ART, oy * ART);
}

/** A one-shot puff of particles that cleans up after itself. */
export function burst(
  scene: Phaser.Scene,
  x: number,
  y: number,
  tint: number,
  count: number,
  options: { speed?: number; gravity?: number; life?: number; size?: number; depth?: number } = {},
): void {
  const speed = options.speed ?? 170;
  const life = options.life ?? 420;
  const emitter = scene.add.particles(x, y, TEX.particle, {
    speed: { min: speed * 0.3, max: speed },
    angle: { min: 0, max: 360 },
    lifespan: life,
    gravityY: options.gravity ?? 420,
    scale: { start: (options.size ?? 1) * 0.42, end: 0 },
    alpha: { start: 1, end: 0 },
    tint,
    emitting: false,
  });
  emitter.setDepth(options.depth ?? 40);
  emitter.explode(count);
  scene.time.delayedCall(life + 80, () => emitter.destroy());
}
