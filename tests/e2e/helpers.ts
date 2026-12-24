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
  page.evaluate(() => window.__DECODIFY__!.scene.getScenes(true).map((s) => s.scene.key));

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

/** Taps the wire to the speakers; `window.peak(ms)` and `window.quietest(ms)` report on it. */
export async function listen(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const taps: AnalyserNode[] = [];
    const connect = AudioNode.prototype.connect as (
      this: AudioNode,
      ...args: unknown[]
    ) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] instanceof AudioDestinationNode) {
        const tap = this.context.createAnalyser();
        connect.call(this, tap);
        taps.push(tap);
      }
      return connect.apply(this, args);
    } as typeof AudioNode.prototype.connect;
    const level = () => {
      let most = 0;
      const data = new Float32Array(2048);
      for (const tap of taps) {
        tap.getFloatTimeDomainData(data);
        for (const v of data) most = Math.max(most, Math.abs(v));
      }
      return most;
    };
    (window as any).quietest = async (ms: number) => {
      let least = 1;
      for (const end = performance.now() + ms; performance.now() < end;) {
        least = Math.min(least, level());
        await new Promise((r) => setTimeout(r, 20));
      }
      return least;
    };
    (window as any).peak = async (ms: number) => {
      let most = 0;
      for (const end = performance.now() + ms; performance.now() < end;) {
        most = Math.max(most, level());
        await new Promise((r) => setTimeout(r, 20));
      }
      return most;
    };
  });
}
