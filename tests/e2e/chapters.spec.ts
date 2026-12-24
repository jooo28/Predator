import { expect, test } from '@playwright/test';
import { installBot } from '../play/bot';
import { ROUTES, solvePuzzle } from '../play/chapters';
import { collectErrors, openTitle, startChapter } from './helpers';

/** Every chapter, played start to finish with real key presses. */
for (const [id, route] of Object.entries(ROUTES)) {
  test(`${id} can be finished with all its evidence`, async ({ page }) => {
    const errors = collectErrors(page);
    await openTitle(page);
    await startChapter(page, id);
    await page.evaluate(installBot);
    await page.evaluate(() => (window as any).bot.begin());
    await route(
      (fn) => page.evaluate(`(${fn.toString()})(window.bot)`),
      (puzzle) => solvePuzzle(page, puzzle),
    );
    const save = await page.evaluate(() => JSON.parse(localStorage.getItem('predator.save.v1')!));
    const state = await page.evaluate(() => (window as any).bot.state());
    console.log(
      `${id}: ${state.seconds}s, evidence ${save.best[id]?.fragments}/3, rank ${save.best[id]?.rank}, lowest health ${state.minLives}`,
    );
    expect(save.best[id].fragments).toBe(3);
    expect(errors, errors.join('\n')).toEqual([]);
  });
}
