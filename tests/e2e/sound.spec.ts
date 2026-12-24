import { expect, test } from '@playwright/test';
import { click, listen, openTitle } from './helpers';

/** Listens to what actually reaches the speakers. */
test('sound waits for a gesture, then obeys each volume on its own', async ({ page }) => {
  // No lightning in this mode, so random thunder can neither break a silence nor pass for a click.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await listen(page);
  const peak = (ms = 2000): Promise<number> => page.evaluate((t) => (window as any).peak(t), ms);
  const volumes = async (music: number, effects: number) => {
    await click(page, 'settings');
    await page.locator('#set-music').fill(String(music));
    await page.locator('#set-sfx').fill(String(effects));
    await click(page, 'done');
    await page.waitForTimeout(3000);
  };
  await openTitle(page);
  expect(await peak(500)).toBe(0);
  await page.mouse.click(600, 150);
  await expect.poll(() => peak(1000)).toBeGreaterThan(0.01);

  await volumes(0, 80);
  expect(await peak()).toBeLessThan(0.002);
  // The menu click is short, so a busy machine may need another go to catch it.
  await expect
    .poll(async () => {
      const during = peak(2000);
      await click(page, 'controls');
      await click(page, 'done');
      return during;
    })
    .toBeGreaterThan(0.01);

  await volumes(70, 0);
  await expect.poll(() => peak(1000)).toBeGreaterThan(0.01);
  await volumes(0, 0);
  expect(await peak()).toBeLessThan(0.002);
});
