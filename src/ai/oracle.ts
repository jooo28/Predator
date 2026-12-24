import { aiConfig, ask, askLines } from '@/ai/client';
import { bus } from '@/core/EventBus';
import type { Npc } from '@/entities/Npc';

export interface OracleContext {
  levelId: string;
  levelName: string;
  deaths: number;
  fragments: number;
  fragmentsTotal: number;
}

const OFFLINE_HINTS: Record<string, string> = {
  ch01: 'Two jumps and then a lunge will cross almost anything.',
  ch02: 'The missing fire escape is only there while your echo sense is on.',
  ch03: 'Wait in the dark for the lamp to swing away, or put it out with a quill.',
  ch04: 'You cannot be hurt in the middle of a lunge. Go straight through the beam.',
  ch05: 'Do not wait for the water. Aim for the next ring as soon as you let go.',
  ch06: 'Save your echo sense for the crown of the tower. You will need all of it.',
  ch07: 'Krail cannot turn once he charges. Let him meet the wall, then lunge.',
  ch08: 'Jump early for the gantries, and never stop running east.',
  ch09: 'If Encore throws two shadows, only one of them has an echo.',
  ch10: 'Resonators first, all three. Then get close before he recovers.',
};
const OFFLINE_DEFAULT = 'Light the lamps as you pass. They heal you and hold your place.';

/** After a failed call, skip the network for this long and use offline content. */
const OFFLINE_BACKOFF_MS = 60_000;

/**
 * GameScene is recreated on every death and restart, so without caching each
 * respawn would fire a fresh request and re-announce Odile's status.
 * Dialogue is cached per level + death count (Odile still reacts to deaths),
 * the status badge shows once per level, and failures back off for a minute.
 */
const dialogueCache = new Map<string, Promise<string[] | null>>();
const announced = new Set<string>();
let offlineUntil = 0;

function isBackingOff(): boolean {
  return !aiConfig().baseUrl || Date.now() < offlineUntil;
}

function markOffline(): void {
  offlineUntil = Date.now() + OFFLINE_BACKOFF_MS;
}

/**
 * Optional, non-blocking replacement for Odile's opening lines.
 * Never stalls play; the written lines stay when there is no model.
 */
export function enhanceNpcDialogue(npc: Npc, context: OracleContext): void {
  const levelKey = `${context.levelId}:${context.levelName}`;
  const key = `${levelKey}:${context.deaths}`;

  let request = dialogueCache.get(key);
  if (!request) {
    if (isBackingOff()) {
      request = Promise.resolve(null);
    } else {
      const prompt = [
        `You are Odile Marsh, a dry, kind, retired radio operator guiding a masked vigilante by call box in the noir city of Graven.`,
        `The vigilante is starting "${context.levelName}" and has fallen ${context.deaths} times here.`,
        `Write exactly 3 short lines (max 12 words each): one about the place, two practical. Reveal no plot.`,
        `Plain text lines only, no quotes, no numbering.`,
      ].join(' ');

      request = askLines(prompt, { temperature: 0.7 }).then((lines) => {
        if (!lines || lines.length === 0) {
          // Do not cache failures: a later attempt may find the server online.
          dialogueCache.delete(key);
          markOffline();
          return null;
        }
        return lines;
      });
      dialogueCache.set(key, request);
    }
  }

  void request.then((lines) => {
    if (!npc.active) return;
    const online = Boolean(lines && lines.length > 0);
    if (lines && online) npc.setLines(lines.slice(0, 3));

    if (announced.has(levelKey)) return;
    announced.add(levelKey);
    bus.emit('ai:status', { online });
  });
}

/**
 * Triggered after repeated deaths on a stage: fetches a one-line tactical
 * tip from the model, or one of the written ones when offline.
 */
export function requestAdaptiveHint(context: OracleContext): void {
  const fallback = OFFLINE_HINTS[context.levelId] ?? OFFLINE_DEFAULT;
  if (isBackingOff()) {
    bus.emit('bark', { who: 'Odile', text: fallback });
    return;
  }

  const prompt = `You are Odile Marsh, a dry, kind radio operator. In one sentence (max 14 words) give a masked vigilante a practical platforming tip for "${context.levelName}" after ${context.deaths} falls. Mention the lunge, echo sense or double jump.`;

  void ask(prompt, { temperature: 0.6 }).then((reply) => {
    if (!reply) markOffline();
    const tip = reply ? reply.replace(/^["']|["']$/g, '').slice(0, 110) : fallback;
    bus.emit('bark', { who: 'Odile', text: tip });
  });
}
