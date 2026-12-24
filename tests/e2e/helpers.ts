import { expect, type Page } from '@playwright/test';

export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  return errors;
}

export const scenes = (page: Page): Promise<string[]> =>
  page.evaluate(() => window.__PREDATOR__!.scene.getScenes(true).map((s) => s.scene.key));

export const readSave = (page: Page): Promise<any> =>
  page.evaluate(() => JSON.parse(localStorage.getItem('predator.save.v1') ?? 'null'));

export async function openTitle(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('.title').waitFor({ timeout: 30_000 });
}

export const click = (page: Page, id: string): Promise<void> =>
  page.locator(`[data-id="${id}"]:visible`).last().click();

/** Title -> chapter map -> briefing -> play, the way a player would. */
export async function startChapter(page: Page, id: string): Promise<void> {
  await click(page, 'chapters');
  await page.locator('.map').waitFor();
  await page.keyboard.press('u');
  await page.locator(`.node[data-id="${id}"]`).click();
  await click(page, 'play');
  await page.locator('.card').waitFor();
  await click(page, 'next');
  await page.locator('.line').first().waitFor();
  await click(page, 'skip');
  await page.locator('.briefing').waitFor();
  await click(page, 'begin');
  await expect.poll(() => scenes(page)).toEqual(expect.arrayContaining(['Game', 'Hud']));
}

/** Runs on the audio thread: reports the loudest sample of every 16 blocks (about 45 ms). */
const METER = `
registerProcessor('meter', class extends AudioWorkletProcessor {
  constructor() { super(); this.most = 0; this.blocks = 0; }
  process([input]) {
    for (const channel of input)
      for (const v of channel) this.most = Math.max(this.most, Math.abs(v));
    if (++this.blocks === 16) {
      this.port.postMessage({ at: currentTime, level: this.most });
      this.most = this.blocks = 0;
    }
    return true;
  }
});`;

/**
 * Taps the wire to the speakers; `window.peak(ms)` and `window.quietest(ms)`
 * report on it. The meter hears every sample. Sampling from the page instead
 * misses a short click whenever a slow machine is busy drawing.
 */
export async function listen(page: Page): Promise<void> {
  await page.addInitScript((code) => {
    interface Meter {
      ctx: AudioContext;
      ready: Promise<void>;
      heard: Array<{ at: number; level: number }>;
    }
    let meter: Meter | undefined;
    const connect = AudioNode.prototype.connect as (
      this: AudioNode,
      ...args: unknown[]
    ) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] instanceof AudioDestinationNode) {
        if (meter) throw new Error('the meter expects one wire to the speakers');
        const ctx = this.context as AudioContext;
        const heard: Meter['heard'] = [];
        const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
        const ready = ctx.audioWorklet.addModule(url).then(() => {
          const node = new AudioWorkletNode(ctx, 'meter', { numberOfOutputs: 0 });
          node.port.onmessage = (event) => heard.push(event.data);
          connect.call(this, node);
        });
        meter = { ctx, ready, heard };
      }
      return connect.apply(this, args);
    } as typeof AudioNode.prototype.connect;

    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    /** Levels heard over the next `ms`; none if there is no sound engine running. */
    const levels = async (ms: number): Promise<number[]> => {
      await meter?.ready;
      const from = meter?.ctx.currentTime ?? 0;
      await sleep(ms);
      if (!meter) return [];
      await meter.ready;
      const { ctx, heard } = meter;
      if (ctx.state !== 'running') return [];
      // Reports queue up while the page is busy: wait for the last of them.
      const to = ctx.currentTime;
      for (let i = 0; i < 100 && !(heard.length && heard.at(-1)!.at >= to); i++) await sleep(20);
      const during = heard.filter((h) => h.at >= from);
      if (during.length === 0) throw new Error('sound is running but the meter heard nothing');
      heard.length = 0;
      return during.map((h) => h.level);
    };
    (window as any).peak = async (ms: number) => Math.max(0, ...(await levels(ms)));
    (window as any).quietest = async (ms: number) => {
      const all = await levels(ms);
      return all.length ? Math.min(...all) : 0;
    };
  }, METER);
}
