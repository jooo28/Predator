import { expect, test } from '@playwright/test';
import { installBot } from '../play/bot';
import { ROUTES, solvePuzzle } from '../play/chapters';
import { click, collectErrors, openTitle, readSave, scenes } from './helpers';

/** One save, New Game to credits, through the menus a player uses. */
test('the whole game can be finished in order from a new save', async ({ page }) => {
  test.setTimeout(600_000);
  const errors = collectErrors(page);
  const ids = Object.keys(ROUTES);
  const skipStory = async () => {
    await page.locator('.line').first().waitFor();
    await click(page, 'skip');
  };
  await openTitle(page);
  await expect(page.locator('h1')).toContainText('PREDATOR: ECHOES OF GOTHAM', {
    ignoreCase: true,
  });
  await click(page, 'start');
  await skipStory();

  for (const [i, id] of ids.entries()) {
    await page.locator('.card').waitFor();
    await click(page, 'next');
    await skipStory();
    await page.locator('.briefing').waitFor();
    await click(page, 'begin');
    await expect.poll(() => scenes(page)).toEqual(expect.arrayContaining(['Game', 'Hud']));
    const before = await readSave(page);
    expect(before.current).toBe(id);
    expect(before.unlocked).toEqual(ids.slice(0, i + 1));

    await page.evaluate(installBot);
    await page.evaluate(() => (window as any).bot.begin());
    await ROUTES[id](
      (fn) => page.evaluate(`(${fn.toString()})(window.bot)`),
      (puzzle) => solvePuzzle(page, puzzle),
    );
    await page.evaluate(() => (window as any).bot.release());
    await page.locator('.result-won').waitFor();
    console.log(`campaign ${id} done`);

    if (id === 'ch05') {
      // Close the page on the result screen. Progress must already be safe.
      await page.reload();
      await page.locator('.title').waitFor();
      await click(page, 'continue');
      continue;
    }
    await click(page, 'continue');
    await skipStory();
  }

  await expect(page.locator('.credits')).toContainText('The night remembers');
  await click(page, 'title');
  await expect(page.locator('.title')).toContainText('Story complete');
  expect((await readSave(page)).finished).toBe(true);
  await click(page, 'chapters');
  await expect(page.locator('.node-done')).toHaveCount(10);
  expect(errors, errors.join('\n')).toEqual([]);
});
