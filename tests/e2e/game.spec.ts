import { expect, test, type Page } from '@playwright/test';
import { installBot } from '../play/bot';
import { solvePuzzle } from '../play/chapters';
import { click, collectErrors, openTitle, readSave, scenes, startChapter } from './helpers';

const SAVE = 'predator.save.v1';
const progress = {
  version: 1,
  started: true,
  current: 'ch03',
  run: null,
  finished: false,
  unlocked: ['ch01', 'ch02', 'ch03'],
  best: {
    ch01: { coins: 9, score: 900, fragments: 3, timeMs: 61000, rank: 'S' },
    ch02: { coins: 5, score: 700, fragments: 2, timeMs: 90000, rank: 'A' },
  },
};
const seed = (page: Page, value: unknown) =>
  page.addInitScript(
    ([key, text]) => {
      if (!sessionStorage.getItem('seeded')) localStorage.setItem(key, text);
      sessionStorage.setItem('seeded', '1');
    },
    [SAVE, typeof value === 'string' ? value : JSON.stringify(value)] as const,
  );
const game = <T>(page: Page, fn: (scene: any) => T): Promise<T> =>
  page.evaluate(`(${fn.toString()})(window.__PREDATOR__.scene.getScene('Game'))`) as Promise<T>;

let errors: string[];
test.beforeEach(({ page }) => {
  errors = collectErrors(page);
});
test.afterEach(() => {
  expect(errors, errors.join('\n')).toEqual([]);
});

test('a new game runs from the title through the story into chapter 1, without leaving this site', async ({
  page,
  baseURL,
}) => {
  const away: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL!) && !/^(data|blob):/.test(r.url())) away.push(r.url());
  });
  await openTitle(page);
  await expect(page).toHaveTitle('PREDATOR: ECHOES OF GOTHAM');
  await expect(page.locator('h1')).toHaveText(/PREDATOR: ECHOES OF GOTHAM$/);
  await expect(page.locator('h1')).toBeInViewport();
  await expect(page.locator('.title-tag')).toHaveText('THE NIGHT REMEMBERS. THE DARKNESS REVEALS.');
  await expect(page.locator('.title')).toContainText('THE NIGHT REMEMBERS. THE DARKNESS REVEALS.');
  await expect(page.locator('[data-id="continue"]')).toHaveCount(0);
  await click(page, 'start');
  await page.locator('.line').first().waitFor();
  await click(page, 'skip');
  await page.locator('.card').waitFor();
  await click(page, 'next');
  await page.locator('.line').first().waitFor();
  await click(page, 'skip');
  await expect(page.locator('.briefing')).toContainText('The Signal');
  await click(page, 'begin');
  await expect.poll(() => scenes(page)).toEqual(expect.arrayContaining(['Game', 'Hud']));
  await expect(page.locator('.hud')).toContainText('Reach the Station Nine transmitter');
  expect(await readSave(page)).toMatchObject({ started: true, current: 'ch01' });
  expect(away).toEqual([]);
});

test('a lamp saves the run, and Continue returns to it after a refresh', async ({ page }) => {
  await openTitle(page);
  await startChapter(page, 'ch01');
  await page.evaluate(installBot);
  await page.evaluate(() => {
    const bot = (window as any).bot;
    bot.hop(8.5, { from: 6, y: 11 });
    bot.hop(20, { from: 15, dbl: true, y: 12 });
    bot.hop(26.5, { from: 24, y: 10 });
    bot.go(30);
    bot.hop(39, { from: 31, dbl: true, dash: true, y: 13 });
    bot.go(41.8);
    bot.lunge(1);
    bot.go(49);
  });
  const run = (await readSave(page)).run;
  expect(run.checkpoint).not.toBeNull();

  await page.reload();
  await page.locator('.title').waitFor();
  await click(page, 'continue');
  await expect.poll(() => scenes(page)).toContain('Game');
  const at = await game(page, (s) => ({ x: s.player.x, id: s.levelDef.id }));
  expect(at.id).toBe('ch01');
  expect(Math.abs(at.x - run.checkpoint.x)).toBeLessThan(40);
});

test('New game asks before erasing a save', async ({ page }) => {
  await seed(page, progress);
  await openTitle(page);
  await click(page, 'new');
  await click(page, 'cancel');
  expect((await readSave(page)).unlocked).toHaveLength(3);
  await click(page, 'new');
  await click(page, 'confirm');
  await page.locator('.line').first().waitFor();
  expect(await readSave(page)).toMatchObject({ current: 'ch01', unlocked: ['ch01'], best: {} });
});

for (const [name, text] of [
  ['broken JSON', '{"version":1,"unl'],
  ['the wrong shape', '[1,2,3]'],
  ['a future version', '{"version":99,"started":true}'],
] as const) {
  test(`a save with ${name} opens a clean title screen`, async ({ page }) => {
    await seed(page, text);
    await openTitle(page);
    await expect(page.locator('[data-id="start"]')).toBeVisible();
    await click(page, 'start');
    await page.locator('.line').first().waitFor();
    expect(await readSave(page)).toMatchObject({ version: 1, started: true, current: 'ch01' });
  });
}

test('chapters unlock in order; U opens them all and G starts a patrol', async ({ page }) => {
  await seed(page, progress);
  await openTitle(page);
  await click(page, 'chapters');
  await expect(page.locator('.node')).toHaveCount(10);
  await expect(page.locator('.node-done')).toHaveCount(2);
  await expect(page.locator('.node-locked')).toHaveCount(7);
  await page.locator('.node[data-id="ch04"]').click();
  await expect(page.locator('.dossier')).toContainText('Finish chapter 3');
  await expect(page.locator('[data-id="play"]')).toHaveCount(0);
  await page.keyboard.press('u');
  await expect(page.locator('.node-locked')).toHaveCount(0);
  await page.keyboard.press('g');
  await expect.poll(() => scenes(page)).toContain('Game');
  expect(await game(page, (s) => s.levelDef.id)).toBe('patrol');
  // A patrol never touches the story.
  expect((await readSave(page)).current).toBe('ch03');
});

test('finishing a chapter shows the result, tells the outro and unlocks the next', async ({
  page,
}) => {
  await seed(page, { ...progress, current: 'ch01', unlocked: ['ch01'], best: {} });
  await openTitle(page);
  await click(page, 'continue');
  await page.locator('.card').waitFor();
  await click(page, 'next');
  await click(page, 'skip');
  await click(page, 'begin');
  await expect.poll(() => scenes(page)).toContain('Hud');
  await game(page, (s) => s.completeLevel());
  await page.locator('.result-won').waitFor();
  expect((await readSave(page)).unlocked).toEqual(['ch01', 'ch02']);
  await click(page, 'continue');
  await page.locator('.line').first().waitFor();
  await click(page, 'skip');
  await page.locator('.card').waitFor();
  await click(page, 'next');
  await click(page, 'skip');
  await expect(page.locator('.briefing')).toContainText('Tanner');
});

test('pause freezes the world, and restart starts the chapter again', async ({ page }) => {
  await openTitle(page);
  await startChapter(page, 'ch01');
  await page.keyboard.down('d');
  await expect.poll(() => game(page, (s) => s.player.x), { timeout: 20_000 }).toBeGreaterThan(150);
  await page.keyboard.up('d');
  await page.keyboard.press('Escape');
  await page.locator('.pause').waitFor();
  const before = await game(page, (s) => ({ x: s.player.x, t: s.clock }));
  await page.waitForTimeout(700);
  expect(await game(page, (s) => ({ x: s.player.x, t: s.clock }))).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(page.locator('.pause')).toHaveCount(0);
  await expect.poll(() => game(page, (s) => s.clock)).toBeGreaterThan(before.t);

  await page.keyboard.press('p');
  await page.locator('.pause').waitFor();
  await click(page, 'restart');
  await click(page, 'confirm');
  await expect(page.locator('.pause')).toHaveCount(0);
  await expect.poll(() => game(page, (s) => s.player.x)).toBeLessThan(120);
  expect(await scenes(page)).toEqual(expect.arrayContaining(['Game', 'Hud']));
});

test('losing all health offers a way back', async ({ page }) => {
  await openTitle(page);
  await startChapter(page, 'ch02');
  await page.evaluate(installBot);
  // Five falls, stepping the clock through each respawn.
  await page.evaluate(() => {
    const scene = window.__PREDATOR__!.scene;
    for (let fall = 0; fall < 5; fall++) {
      (scene.getScene('Game') as any).killPlayer();
      for (let i = 0; i < 90; i++) (window as any).bot.raw();
    }
  });
  await page.locator('.result-lost').waitFor();
  await page.evaluate(() => {
    (window as any).bot.release();
  });
  await click(page, 'retry');
  await expect.poll(() => scenes(page)).toContain('Hud');
  await expect(page.locator('.hud-health .on')).toHaveCount(5);
});

test('music and effects have separate volumes that survive a refresh', async ({ page }) => {
  await openTitle(page);
  await click(page, 'settings');
  await page.locator('#set-music').fill('0');
  await page.locator('#set-sfx').fill('35');
  await click(page, 'done');
  await page.reload();
  await page.locator('.title').waitFor();
  await click(page, 'settings');
  await expect(page.locator('#set-music')).toHaveValue('0');
  await expect(page.locator('#set-sfx')).toHaveValue('35');
});

test('both endings lead to the credits and back to the menu', async ({ page }) => {
  await seed(page, {
    ...progress,
    current: 'ch10',
    unlocked: Array.from({ length: 10 }, (_, i) => `ch${String(i + 1).padStart(2, '0')}`),
  });
  await openTitle(page);
  for (const choice of ['whole', 'withheld']) {
    await startChapter(page, 'ch10');
    await page.evaluate(installBot);
    await game(page, (s) => {
      s.killPlayer = () => {};
      s.wound = () => {};
      s.player.body.reset(95.5 * 32, 19.5 * 32);
    });
    await page.evaluate(() => {
      const b = (window as any).bot;
      b.wait(500);
      b.use();
    });
    await solvePuzzle(page, 'broadcast', choice);
    await page.evaluate(() => {
      (window as any).bot.finish(101);
      (window as any).bot.release();
    });
    await page.locator('.result-won').waitFor();
    await click(page, 'continue');
    await page.locator('.line').first().waitFor();
    await click(page, 'skip');
    await expect(page.locator('.credits')).toContainText(
      choice === 'whole' ? 'your own included' : /./,
    );
    expect((await readSave(page)).finished).toBe(true);
    await click(page, 'title');
    await expect(page.locator('.title')).toContainText('Story complete');
  }
});

for (const [name, viewport] of [
  ['upright phone', { width: 360, height: 740 }],
  ['sideways phone', { width: 780, height: 360 }],
  ['tablet', { width: 820, height: 1180 }],
] as const) {
  test.describe(name, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });
    test('fits the screen and plays by touch', async ({ page }) => {
      const fits = async (where: string) => {
        const bad = await page.evaluate(() => {
          const out = [
            ...document.querySelectorAll<HTMLElement>('#ui button, #ui h1, #ui h2'),
          ].filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.width > 0 &&
              getComputedStyle(el).visibility !== 'hidden' &&
              (r.left < -1 || r.right > innerWidth + 1)
            );
          });
          return {
            overflow: document.documentElement.scrollWidth - innerWidth,
            out: out.map((el) => el.textContent),
          };
        });
        expect(bad, where).toEqual({ overflow: 0, out: [] });
      };
      await openTitle(page);
      await fits('title');
      await click(page, 'chapters');
      await page.locator('.map').waitFor();
      await fits('chapters');
      await page.locator('[data-id="play"]').click();
      await page.locator('.card').waitFor();
      await fits('card');
      await click(page, 'next');
      await page.locator('.line').first().waitFor();
      await fits('dialogue');
      await click(page, 'skip');
      await page.locator('.briefing').waitFor();
      await fits('briefing');
      await click(page, 'begin');
      await expect.poll(() => scenes(page)).toContain('Hud');
      await fits('play');
      const start = await game(page, (s) => s.player.x);
      const right = page.locator('[data-action="right"]');
      await right.dispatchEvent('pointerdown', { button: 0, pointerId: 1, isPrimary: true });
      await expect
        .poll(() => game(page, (s) => s.player.x), { timeout: 20_000 })
        .toBeGreaterThan(start + 30);
      await right.dispatchEvent('pointerup', { pointerId: 1 });
    });
  });
}

test('progress and mute stored under the old key names carry over', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem(
      'decodify.save.v1',
      JSON.stringify({
        version: 1,
        started: true,
        current: 'ch03',
        unlocked: ['ch01', 'ch02', 'ch03'],
      }),
    );
    localStorage.setItem('decodify.muted.v1', '1');
  });
  await openTitle(page);
  await expect(page.locator('.title')).toContainText('Chapter 3 in progress');
  await click(page, 'settings');
  await expect(page.locator('#set-music')).toHaveValue('0');
  await click(page, 'done');
  expect(await page.evaluate(() => Object.keys(localStorage).sort())).toEqual([
    'predator.save.v1',
    'predator.settings.v1',
  ]);
  await page.reload();
  await expect(page.locator('.title')).toContainText('Chapter 3 in progress');
});
