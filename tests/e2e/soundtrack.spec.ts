import { expect, test, type Page } from '@playwright/test';
import { click, collectErrors, listen, openTitle, scenes, startChapter } from './helpers';

/** A plain tone made here, so the tests need no music file. */
function tone(seconds: number): Buffer {
  const rate = 8000;
  const wav = Buffer.alloc(44 + rate * seconds * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + rate * seconds * 2, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(rate * seconds * 2, 40);
  for (let i = 0; i < rate * seconds; i++)
    wav.writeInt16LE(Math.round(Math.sin((i / rate) * 2 * Math.PI * 330) * 16000), 44 + i * 2);
  return wav;
}

async function serve(page: Page, body: Buffer): Promise<void> {
  await page.route('**/test-track.wav', (route) => {
    const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '');
    const from = Number(range?.[1] ?? 0);
    const to = range?.[2] ? Number(range[2]) : body.length - 1;
    return route.fulfill({
      status: range ? 206 : 200,
      contentType: 'audio/wav',
      headers: {
        'Accept-Ranges': 'bytes',
        ...(range && { 'Content-Range': `bytes ${from}-${to}/${body.length}` }),
      },
      body: body.subarray(from, to + 1),
    });
  });
}

const use = (page: Page) =>
  page.evaluate(() => window.__PREDATOR__!.registry.get('sound').useSoundtrack('test-track.wav'));
interface Playing {
  position: number;
  playing: boolean;
  loops: number;
  url: string;
  level: number;
}
const state = (page: Page): Promise<Playing | null> =>
  page.evaluate(() => window.__PREDATOR__!.registry.get('sound').soundtrackState);
const peak = (page: Page, ms = 600): Promise<number> =>
  page.evaluate((t) => (window as any).peak(t), ms);

for (const touch of [false, true]) {
  test.describe(touch ? 'on a phone' : 'on a computer', () => {
    test.use(
      touch ? { viewport: { width: 780, height: 360 }, hasTouch: true, isMobile: true } : {},
    );

    test('one track plays through menus, story, play and pause without restarting', async ({
      page,
    }) => {
      const errors = collectErrors(page);
      await listen(page);
      await serve(page, tone(300));
      await openTitle(page);
      await use(page);
      expect(await state(page)).toBeNull();
      expect(await peak(page)).toBe(0);

      const at = async (min: number) => {
        await expect.poll(async () => (await state(page))?.position ?? 0).toBeGreaterThan(min);
        const now = (await state(page))!;
        expect(now.playing).toBe(true);
        expect(now.loops).toBe(0);
        return now.position;
      };
      // The first tap is an ordinary menu button.
      await startChapter(page, 'ch02');
      const playing = await at(1);
      expect(await peak(page)).toBeGreaterThan(0.05);

      await page.getByRole('button', { name: /pause/i }).click();
      await expect.poll(async () => (await state(page))!.playing).toBe(false);
      const held = (await state(page))!.position;
      expect(held).toBeGreaterThan(playing);
      await page.waitForTimeout(1200);
      expect((await state(page))!.position).toBeCloseTo(held, 1);
      await click(page, 'resume');
      await at(held + 0.5);

      // Leaving from the pause menu must not leave the music held.
      await page.getByRole('button', { name: /pause/i }).click();
      await expect.poll(async () => (await state(page))!.playing).toBe(false);
      await click(page, 'title');
      await expect.poll(() => scenes(page)).toContain('Title');
      await at(held + 1);

      // A refresh starts silent and plays again from the first tap.
      await page.reload();
      await page.locator('.title').waitFor();
      await use(page);
      expect(await peak(page)).toBe(0);
      await click(page, 'chapters');
      await at(0.3);
      expect(errors, errors.join('\n')).toEqual([]);
    });
  });
}

test('the end crossfades into the beginning without a gap', async ({ page }) => {
  await listen(page);
  await serve(page, tone(8));
  await openTitle(page);
  await use(page);
  await click(page, 'settings');
  await expect.poll(async () => (await state(page))?.position ?? 0).toBeGreaterThan(2);
  // Watch across the first join, then see it happen again.
  const least = await page.evaluate(() => (window as any).quietest(8000));
  expect((await state(page))!.loops).toBeGreaterThanOrEqual(1);
  expect(least).toBeGreaterThan(0.05);
  await expect
    .poll(async () => (await state(page))!.loops, { timeout: 15_000 })
    .toBeGreaterThanOrEqual(2);
});

test('mute and the music volume control the track', async ({ page }) => {
  await listen(page);
  await serve(page, tone(300));
  await openTitle(page);
  await use(page);
  await click(page, 'settings');
  await page.locator('#set-music').fill('80');
  await expect.poll(() => peak(page)).toBeGreaterThan(0.1);
  await page.locator('#set-music').fill('0');
  await expect.poll(() => peak(page)).toBeLessThan(0.003);
  await page.locator('#set-music').fill('80');
  await expect.poll(() => peak(page)).toBeGreaterThan(0.1);
  await click(page, 'done');
  await startChapter(page, 'ch01');
  await page.keyboard.press('m');
  await expect.poll(() => peak(page)).toBeLessThan(0.003);
  await page.keyboard.press('m');
  await expect.poll(() => peak(page)).toBeGreaterThan(0.05);
});

test('a broken music file falls back to the built-in music', async ({ page }) => {
  await listen(page);
  await serve(page, Buffer.from('this is not audio'));
  await openTitle(page);
  await use(page);
  await click(page, 'settings');
  await expect.poll(() => state(page)).toBeNull();
  await expect.poll(() => peak(page, 1500)).toBeGreaterThan(0.01);
});

test('the shipped score: each scene has its piece, and each piece keeps its place', async ({
  page,
}) => {
  const errors = collectErrors(page);
  const files = new Set<string>();
  page.on('request', (r) => {
    if (/\.mp3/.test(r.url())) files.add(r.url());
  });
  await listen(page);
  await openTitle(page);
  await page.waitForTimeout(500);
  expect(files.size).toBe(0);

  const piece = async (name: string, min = 0.5) => {
    await expect.poll(async () => (await state(page))?.url).toContain(`/${name}-`);
    await expect.poll(async () => (await state(page))!.position).toBeGreaterThan(min);
    expect(await state(page)).toMatchObject({ playing: true, level: 1 });
    expect(await peak(page, 1500)).toBeGreaterThan(0.01);
    return (await state(page))!.position;
  };
  await click(page, 'settings');
  await piece('title', 3);
  await click(page, 'done');
  // Only the piece in use is fetched.
  expect(files.size).toBe(1);

  await startChapter(page, 'ch07');
  await piece('exploration');
  await page.evaluate(() => (window.__PREDATOR__!.scene.getScene('Game') as any).beginBoss());
  const explored = await page.evaluate(() => {
    const s = window.__PREDATOR__!.registry.get('sound').soundtrack;
    return Math.max(...s.places.values());
  });
  await piece('boss');
  await page.evaluate(() => (window.__PREDATOR__!.scene.getScene('Game') as any).endBoss());
  await expect.poll(async () => (await state(page))?.url).toContain('/exploration-');
  await expect.poll(async () => (await state(page))!.position).toBeGreaterThan(0.5);

  await page.getByRole('button', { name: /pause/i }).click();
  await click(page, 'title');
  // The title piece was past 3 seconds when it was left.
  await piece('title', 3);
  expect(explored).toBeGreaterThan(0.5);
  expect(files.size).toBe(3);
  for (const file of files) expect(new URL(file).origin).toBe(new URL(page.url()).origin);
  expect(errors, errors.join('\n')).toEqual([]);
});
